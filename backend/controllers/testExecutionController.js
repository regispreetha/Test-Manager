const { query, run, get } = require('../config/database');
const logger = require('../utils/logger');
const path = require('path');
const fs = require('fs').promises;

// @desc    Get all test executions
// @route   GET /api/executions
// @access  Private
exports.getTestExecutions = async (req, res, next) => {
  try {
    const { testCaseId, testPlanId, status, executedBy } = req.query;
    let sql = `
      SELECT e.*, tc.title as testCaseTitle, tp.name as testPlanName,
             u.firstName || ' ' || u.lastName as executedByName
      FROM testExecutions e
      LEFT JOIN testCases tc ON e.testCaseId = tc.id
      LEFT JOIN testPlans tp ON e.testPlanId = tp.id
      LEFT JOIN users u ON e.executedBy = u.id
      WHERE 1=1
    `;
    const params = [];

    if (testCaseId) {
      sql += ' AND e.testCaseId = ?';
      params.push(testCaseId);
    }

    if (testPlanId) {
      sql += ' AND e.testPlanId = ?';
      params.push(testPlanId);
    }

    if (status) {
      sql += ' AND e.status = ?';
      params.push(status);
    }

    if (executedBy) {
      sql += ' AND e.executedBy = ?';
      params.push(executedBy);
    }

    sql += ' ORDER BY e.executedAt DESC';

    const executions = await query(sql, params);

    res.json({
      success: true,
      count: executions.length,
      data: executions,
    });
  } catch (error) {
    logger.error('Get test executions error:', error);
    next(error);
  }
};

// @desc    Get single test execution
// @route   GET /api/executions/:id
// @access  Private
exports.getTestExecution = async (req, res, next) => {
  try {
    const execution = await get(
      `SELECT e.*, tc.title as testCaseTitle, tc.steps, tc.expectedResults,
              tp.name as testPlanName, u.firstName || ' ' || u.lastName as executedByName
       FROM testExecutions e
       LEFT JOIN testCases tc ON e.testCaseId = tc.id
       LEFT JOIN testPlans tp ON e.testPlanId = tp.id
       LEFT JOIN users u ON e.executedBy = u.id
       WHERE e.id = ?`,
      [req.params.id]
    );

    if (!execution) {
      return res.status(404).json({
        success: false,
        message: 'Test execution not found',
      });
    }

    // Get attachments
    const attachments = await query(
      'SELECT * FROM testExecutionAttachments WHERE executionId = ?',
      [req.params.id]
    );

    execution.attachments = attachments;

    res.json({
      success: true,
      data: execution,
    });
  } catch (error) {
    logger.error('Get test execution error:', error);
    next(error);
  }
};

// @desc    Create test execution
// @route   POST /api/executions
// @access  Private
exports.createTestExecution = async (req, res, next) => {
  try {
    const {
      testCaseId,
      testPlanId,
      status,
      actualResults,
      notes,
      executionTime,
      environment,
      buildVersion,
    } = req.body;

    const result = await run(
      `INSERT INTO testExecutions (
        testCaseId, testPlanId, status, actualResults, notes, executionTime,
        environment, buildVersion, executedBy
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        testCaseId,
        testPlanId,
        status,
        actualResults,
        notes,
        executionTime,
        environment,
        buildVersion,
        req.user.id,
      ]
    );

    const execution = await get('SELECT * FROM testExecutions WHERE id = ?', [result.lastID]);

    logger.info(`Test execution created for test case ${testCaseId} by ${req.user.email}`);

    res.status(201).json({
      success: true,
      data: execution,
    });
  } catch (error) {
    logger.error('Create test execution error:', error);
    next(error);
  }
};

// @desc    Update test execution
// @route   PUT /api/executions/:id
// @access  Private
exports.updateTestExecution = async (req, res, next) => {
  try {
    const execution = await get('SELECT * FROM testExecutions WHERE id = ?', [req.params.id]);

    if (!execution) {
      return res.status(404).json({
        success: false,
        message: 'Test execution not found',
      });
    }

    const { status, actualResults, notes, executionTime, environment, buildVersion } = req.body;

    await run(
      `UPDATE testExecutions
       SET status = ?, actualResults = ?, notes = ?, executionTime = ?,
           environment = ?, buildVersion = ?
       WHERE id = ?`,
      [status, actualResults, notes, executionTime, environment, buildVersion, req.params.id]
    );

    const updatedExecution = await get('SELECT * FROM testExecutions WHERE id = ?', [req.params.id]);

    logger.info(`Test execution updated: ${req.params.id} by ${req.user.email}`);

    res.json({
      success: true,
      data: updatedExecution,
    });
  } catch (error) {
    logger.error('Update test execution error:', error);
    next(error);
  }
};

// @desc    Delete test execution
// @route   DELETE /api/executions/:id
// @access  Private (Admin, Manager)
exports.deleteTestExecution = async (req, res, next) => {
  try {
    const execution = await get('SELECT * FROM testExecutions WHERE id = ?', [req.params.id]);

    if (!execution) {
      return res.status(404).json({
        success: false,
        message: 'Test execution not found',
      });
    }

    // Delete associated attachments files
    const attachments = await query(
      'SELECT filePath FROM testExecutionAttachments WHERE executionId = ?',
      [req.params.id]
    );

    for (const attachment of attachments) {
      try {
        await fs.unlink(attachment.filePath);
      } catch (err) {
        logger.warn(`Failed to delete file: ${attachment.filePath}`);
      }
    }

    await run('DELETE FROM testExecutions WHERE id = ?', [req.params.id]);

    logger.info(`Test execution deleted: ${req.params.id} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Test execution deleted successfully',
    });
  } catch (error) {
    logger.error('Delete test execution error:', error);
    next(error);
  }
};

// @desc    Upload attachment to test execution
// @route   POST /api/executions/:id/attachments
// @access  Private
exports.uploadAttachment = async (req, res, next) => {
  try {
    const execution = await get('SELECT * FROM testExecutions WHERE id = ?', [req.params.id]);

    if (!execution) {
      return res.status(404).json({
        success: false,
        message: 'Test execution not found',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a file',
      });
    }

    const result = await run(
      `INSERT INTO testExecutionAttachments (
        executionId, fileName, filePath, fileType, fileSize, uploadedBy
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.params.id,
        req.file.originalname,
        req.file.path,
        req.file.mimetype,
        req.file.size,
        req.user.id,
      ]
    );

    const attachment = await get('SELECT * FROM testExecutionAttachments WHERE id = ?', [
      result.lastID,
    ]);

    logger.info(`Attachment uploaded for execution ${req.params.id} by ${req.user.email}`);

    res.status(201).json({
      success: true,
      data: attachment,
    });
  } catch (error) {
    logger.error('Upload attachment error:', error);
    next(error);
  }
};

// @desc    Delete attachment
// @route   DELETE /api/executions/:id/attachments/:attachmentId
// @access  Private
exports.deleteAttachment = async (req, res, next) => {
  try {
    const attachment = await get('SELECT * FROM testExecutionAttachments WHERE id = ?', [
      req.params.attachmentId,
    ]);

    if (!attachment) {
      return res.status(404).json({
        success: false,
        message: 'Attachment not found',
      });
    }

    // Delete file
    try {
      await fs.unlink(attachment.filePath);
    } catch (err) {
      logger.warn(`Failed to delete file: ${attachment.filePath}`);
    }

    await run('DELETE FROM testExecutionAttachments WHERE id = ?', [req.params.attachmentId]);

    logger.info(`Attachment deleted: ${req.params.attachmentId} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Attachment deleted successfully',
    });
  } catch (error) {
    logger.error('Delete attachment error:', error);
    next(error);
  }
};
