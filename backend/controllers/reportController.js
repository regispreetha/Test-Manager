const { query, get } = require('../config/database');
const logger = require('../utils/logger');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const fs = require('fs');
const path = require('path');

// @desc    Get test metrics
// @route   GET /api/reports/metrics
// @access  Private
exports.getMetrics = async (req, res, next) => {
  try {
    const { projectId, startDate, endDate } = req.query;
    let params = [];
    let dateFilter = '';

    if (startDate && endDate) {
      dateFilter = ' AND e.executedAt BETWEEN ? AND ?';
      params.push(startDate, endDate);
    }

    let projectFilter = '';
    if (projectId) {
      projectFilter = ' AND tc.projectId = ?';
      params.push(projectId);
    }

    // Overall execution statistics
    const executionStats = await query(
      `SELECT
        COUNT(*) as totalExecutions,
        SUM(CASE WHEN e.status = 'passed' THEN 1 ELSE 0 END) as passed,
        SUM(CASE WHEN e.status = 'failed' THEN 1 ELSE 0 END) as failed,
        SUM(CASE WHEN e.status = 'blocked' THEN 1 ELSE 0 END) as blocked,
        SUM(CASE WHEN e.status = 'skipped' THEN 1 ELSE 0 END) as skipped,
        AVG(e.executionTime) as avgExecutionTime
      FROM testExecutions e
      LEFT JOIN testCases tc ON e.testCaseId = tc.id
      WHERE 1=1 ${dateFilter} ${projectFilter}`,
      params
    );

    // Test case statistics
    const testCaseStats = await query(
      `SELECT
        COUNT(*) as totalTestCases,
        SUM(CASE WHEN automationStatus = 'automated' THEN 1 ELSE 0 END) as automated,
        SUM(CASE WHEN automationStatus = 'manual' THEN 1 ELSE 0 END) as manual,
        SUM(CASE WHEN automationStatus = 'to_automate' THEN 1 ELSE 0 END) as toAutomate
      FROM testCases
      WHERE 1=1 ${projectId ? ' AND projectId = ?' : ''}`,
      projectId ? [projectId] : []
    );

    // Test cases by priority
    const priorityDistribution = await query(
      `SELECT priority, COUNT(*) as count
      FROM testCases
      WHERE 1=1 ${projectId ? ' AND projectId = ?' : ''}
      GROUP BY priority`,
      projectId ? [projectId] : []
    );

    // Test cases by type
    const typeDistribution = await query(
      `SELECT type, COUNT(*) as count
      FROM testCases
      WHERE 1=1 ${projectId ? ' AND projectId = ?' : ''}
      GROUP BY type`,
      projectId ? [projectId] : []
    );

    // Calculate pass rate
    const passRate =
      executionStats[0].totalExecutions > 0
        ? ((executionStats[0].passed / executionStats[0].totalExecutions) * 100).toFixed(2)
        : 0;

    res.json({
      success: true,
      data: {
        executionStats: executionStats[0],
        testCaseStats: testCaseStats[0],
        passRate,
        priorityDistribution,
        typeDistribution,
      },
    });
  } catch (error) {
    logger.error('Get metrics error:', error);
    next(error);
  }
};

// @desc    Get execution summary
// @route   GET /api/reports/execution-summary
// @access  Private
exports.getExecutionSummary = async (req, res, next) => {
  try {
    const { projectId, testPlanId } = req.query;
    let sql = `
      SELECT
        DATE(e.executedAt) as date,
        COUNT(*) as totalExecutions,
        SUM(CASE WHEN e.status = 'passed' THEN 1 ELSE 0 END) as passed,
        SUM(CASE WHEN e.status = 'failed' THEN 1 ELSE 0 END) as failed,
        SUM(CASE WHEN e.status = 'blocked' THEN 1 ELSE 0 END) as blocked,
        SUM(CASE WHEN e.status = 'skipped' THEN 1 ELSE 0 END) as skipped
      FROM testExecutions e
      LEFT JOIN testCases tc ON e.testCaseId = tc.id
      WHERE 1=1
    `;
    const params = [];

    if (projectId) {
      sql += ' AND tc.projectId = ?';
      params.push(projectId);
    }

    if (testPlanId) {
      sql += ' AND e.testPlanId = ?';
      params.push(testPlanId);
    }

    sql += ' GROUP BY DATE(e.executedAt) ORDER BY date DESC LIMIT 30';

    const summary = await query(sql, params);

    res.json({
      success: true,
      data: summary,
    });
  } catch (error) {
    logger.error('Get execution summary error:', error);
    next(error);
  }
};

// @desc    Get test coverage
// @route   GET /api/reports/coverage
// @access  Private
exports.getTestCoverage = async (req, res, next) => {
  try {
    const { projectId } = req.query;

    // Requirements coverage
    const requirementsCoverage = await query(
      `SELECT
        COUNT(DISTINCT r.id) as totalRequirements,
        COUNT(DISTINCT tc.requirementId) as coveredRequirements
      FROM requirements r
      LEFT JOIN testCases tc ON r.id = tc.requirementId
      WHERE r.projectId = ?`,
      [projectId]
    );

    // Test cases with/without executions
    const executionCoverage = await query(
      `SELECT
        COUNT(DISTINCT tc.id) as totalTestCases,
        COUNT(DISTINCT e.testCaseId) as executedTestCases
      FROM testCases tc
      LEFT JOIN testExecutions e ON tc.id = e.testCaseId
      WHERE tc.projectId = ?`,
      [projectId]
    );

    const coverageData = {
      requirementsCoverage: {
        total: requirementsCoverage[0].totalRequirements,
        covered: requirementsCoverage[0].coveredRequirements,
        percentage:
          requirementsCoverage[0].totalRequirements > 0
            ? (
                (requirementsCoverage[0].coveredRequirements /
                  requirementsCoverage[0].totalRequirements) *
                100
              ).toFixed(2)
            : 0,
      },
      executionCoverage: {
        total: executionCoverage[0].totalTestCases,
        executed: executionCoverage[0].executedTestCases,
        percentage:
          executionCoverage[0].totalTestCases > 0
            ? (
                (executionCoverage[0].executedTestCases / executionCoverage[0].totalTestCases) *
                100
              ).toFixed(2)
            : 0,
      },
    };

    res.json({
      success: true,
      data: coverageData,
    });
  } catch (error) {
    logger.error('Get test coverage error:', error);
    next(error);
  }
};

// @desc    Get trends
// @route   GET /api/reports/trends
// @access  Private
exports.getTrends = async (req, res, next) => {
  try {
    const { projectId, days } = req.query;
    const daysLimit = days || 30;

    const trends = await query(
      `SELECT
        DATE(e.executedAt) as date,
        COUNT(*) as totalExecutions,
        SUM(CASE WHEN e.status = 'passed' THEN 1 ELSE 0 END) as passed,
        SUM(CASE WHEN e.status = 'failed' THEN 1 ELSE 0 END) as failed,
        CAST(SUM(CASE WHEN e.status = 'passed' THEN 1 ELSE 0 END) AS FLOAT) / COUNT(*) * 100 as passRate
      FROM testExecutions e
      LEFT JOIN testCases tc ON e.testCaseId = tc.id
      WHERE e.executedAt >= date('now', '-' || ? || ' days')
      ${projectId ? 'AND tc.projectId = ?' : ''}
      GROUP BY DATE(e.executedAt)
      ORDER BY date ASC`,
      projectId ? [daysLimit, projectId] : [daysLimit]
    );

    res.json({
      success: true,
      data: trends,
    });
  } catch (error) {
    logger.error('Get trends error:', error);
    next(error);
  }
};

// @desc    Export report
// @route   POST /api/reports/export
// @access  Private
exports.exportReport = async (req, res, next) => {
  try {
    const { format, projectId, reportType } = req.body;

    if (!['pdf', 'excel', 'html'].includes(format)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid format. Supported formats: pdf, excel, html',
      });
    }

    // Get report data based on type
    let reportData = {};
    if (reportType === 'metrics') {
      const metrics = await getMetricsData(projectId);
      reportData = metrics;
    } else if (reportType === 'execution') {
      const executions = await getExecutionData(projectId);
      reportData = executions;
    }

    if (format === 'pdf') {
      return exportToPDF(res, reportData, reportType);
    } else if (format === 'excel') {
      return exportToExcel(res, reportData, reportType);
    } else if (format === 'html') {
      return exportToHTML(res, reportData, reportType);
    }
  } catch (error) {
    logger.error('Export report error:', error);
    next(error);
  }
};

// Helper function to get metrics data
const getMetricsData = async (projectId) => {
  const stats = await query(
    `SELECT
      COUNT(*) as totalExecutions,
      SUM(CASE WHEN e.status = 'passed' THEN 1 ELSE 0 END) as passed,
      SUM(CASE WHEN e.status = 'failed' THEN 1 ELSE 0 END) as failed
    FROM testExecutions e
    LEFT JOIN testCases tc ON e.testCaseId = tc.id
    WHERE tc.projectId = ?`,
    [projectId]
  );
  return stats[0];
};

// Helper function to get execution data
const getExecutionData = async (projectId) => {
  const executions = await query(
    `SELECT e.*, tc.title as testCaseTitle, u.firstName || ' ' || u.lastName as executedByName
     FROM testExecutions e
     LEFT JOIN testCases tc ON e.testCaseId = tc.id
     LEFT JOIN users u ON e.executedBy = u.id
     WHERE tc.projectId = ?
     ORDER BY e.executedAt DESC
     LIMIT 100`,
    [projectId]
  );
  return executions;
};

// Helper function to export to PDF
const exportToPDF = (res, data, reportType) => {
  const doc = new PDFDocument();
  const fileName = `${reportType}-report-${Date.now()}.pdf`;

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=${fileName}`);

  doc.pipe(res);

  doc.fontSize(20).text('Test Management Report', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12).text(`Report Type: ${reportType}`);
  doc.text(`Generated: ${new Date().toLocaleString()}`);
  doc.moveDown();

  if (reportType === 'metrics' && data) {
    doc.fontSize(14).text('Execution Statistics', { underline: true });
    doc.fontSize(11).text(`Total Executions: ${data.totalExecutions || 0}`);
    doc.text(`Passed: ${data.passed || 0}`);
    doc.text(`Failed: ${data.failed || 0}`);
  }

  doc.end();
};

// Helper function to export to Excel
const exportToExcel = async (res, data, reportType) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Report');
  const fileName = `${reportType}-report-${Date.now()}.xlsx`;

  if (reportType === 'execution' && Array.isArray(data)) {
    worksheet.columns = [
      { header: 'Test Case', key: 'testCaseTitle', width: 30 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Executed By', key: 'executedByName', width: 20 },
      { header: 'Executed At', key: 'executedAt', width: 20 },
    ];
    worksheet.addRows(data);
  }

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=${fileName}`);

  await workbook.xlsx.write(res);
  res.end();
};

// Helper function to export to HTML
const exportToHTML = (res, data, reportType) => {
  const fileName = `${reportType}-report-${Date.now()}.html`;

  let html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Test Management Report</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        h1 { color: #333; }
        table { border-collapse: collapse; width: 100%; margin-top: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #4CAF50; color: white; }
      </style>
    </head>
    <body>
      <h1>Test Management Report</h1>
      <p><strong>Report Type:</strong> ${reportType}</p>
      <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
  `;

  if (reportType === 'metrics' && data) {
    html += `
      <h2>Execution Statistics</h2>
      <p>Total Executions: ${data.totalExecutions || 0}</p>
      <p>Passed: ${data.passed || 0}</p>
      <p>Failed: ${data.failed || 0}</p>
    `;
  }

  html += `
    </body>
    </html>
  `;

  res.setHeader('Content-Type', 'text/html');
  res.setHeader('Content-Disposition', `attachment; filename=${fileName}`);
  res.send(html);
};

module.exports = {
  getMetrics,
  getExecutionSummary,
  getTestCoverage,
  getTrends,
  exportReport,
};
