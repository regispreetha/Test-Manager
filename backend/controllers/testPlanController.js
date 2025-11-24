const { query, run, get } = require('../config/database');
const logger = require('../utils/logger');

// @desc    Get all test plans
// @route   GET /api/testplans
// @access  Private
exports.getTestPlans = async (req, res, next) => {
  try {
    const { projectId, status } = req.query;
    let sql = `
      SELECT tp.*, p.name as projectName, u.firstName || ' ' || u.lastName as createdByName
      FROM testPlans tp
      LEFT JOIN projects p ON tp.projectId = p.id
      LEFT JOIN users u ON tp.createdBy = u.id
      WHERE 1=1
    `;
    const params = [];

    if (projectId) {
      sql += ' AND tp.projectId = ?';
      params.push(projectId);
    }

    if (status) {
      sql += ' AND tp.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY tp.createdAt DESC';

    const testPlans = await query(sql, params);

    res.json({
      success: true,
      count: testPlans.length,
      data: testPlans,
    });
  } catch (error) {
    logger.error('Get test plans error:', error);
    next(error);
  }
};

// @desc    Get single test plan
// @route   GET /api/testplans/:id
// @access  Private
exports.getTestPlan = async (req, res, next) => {
  try {
    const testPlan = await get(
      `SELECT tp.*, p.name as projectName, u.firstName || ' ' || u.lastName as createdByName
       FROM testPlans tp
       LEFT JOIN projects p ON tp.projectId = p.id
       LEFT JOIN users u ON tp.createdBy = u.id
       WHERE tp.id = ?`,
      [req.params.id]
    );

    if (!testPlan) {
      return res.status(404).json({
        success: false,
        message: 'Test plan not found',
      });
    }

    // Get executions for this plan
    const executions = await query(
      `SELECT e.*, tc.title as testCaseTitle, u.firstName || ' ' || u.lastName as executedByName
       FROM testExecutions e
       LEFT JOIN testCases tc ON e.testCaseId = tc.id
       LEFT JOIN users u ON e.executedBy = u.id
       WHERE e.testPlanId = ?
       ORDER BY e.executedAt DESC`,
      [req.params.id]
    );

    testPlan.executions = executions;

    // Calculate statistics
    const stats = {
      total: executions.length,
      passed: executions.filter((e) => e.status === 'passed').length,
      failed: executions.filter((e) => e.status === 'failed').length,
      blocked: executions.filter((e) => e.status === 'blocked').length,
      skipped: executions.filter((e) => e.status === 'skipped').length,
      in_progress: executions.filter((e) => e.status === 'in_progress').length,
    };

    testPlan.statistics = stats;

    res.json({
      success: true,
      data: testPlan,
    });
  } catch (error) {
    logger.error('Get test plan error:', error);
    next(error);
  }
};

// @desc    Create test plan
// @route   POST /api/testplans
// @access  Private (Admin, Manager)
exports.createTestPlan = async (req, res, next) => {
  try {
    const { projectId, name, description, startDate, endDate, status } = req.body;

    const result = await run(
      `INSERT INTO testPlans (projectId, name, description, startDate, endDate, status, createdBy)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [projectId, name, description, startDate, endDate, status || 'draft', req.user.id]
    );

    const testPlan = await get('SELECT * FROM testPlans WHERE id = ?', [result.lastID]);

    logger.info(`Test plan created: ${name} by ${req.user.email}`);

    res.status(201).json({
      success: true,
      data: testPlan,
    });
  } catch (error) {
    logger.error('Create test plan error:', error);
    next(error);
  }
};

// @desc    Update test plan
// @route   PUT /api/testplans/:id
// @access  Private (Admin, Manager)
exports.updateTestPlan = async (req, res, next) => {
  try {
    const testPlan = await get('SELECT * FROM testPlans WHERE id = ?', [req.params.id]);

    if (!testPlan) {
      return res.status(404).json({
        success: false,
        message: 'Test plan not found',
      });
    }

    const { name, description, startDate, endDate, status } = req.body;

    await run(
      `UPDATE testPlans
       SET name = ?, description = ?, startDate = ?, endDate = ?, status = ?,
           updatedAt = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [name, description, startDate, endDate, status, req.params.id]
    );

    const updatedTestPlan = await get('SELECT * FROM testPlans WHERE id = ?', [req.params.id]);

    logger.info(`Test plan updated: ${name} by ${req.user.email}`);

    res.json({
      success: true,
      data: updatedTestPlan,
    });
  } catch (error) {
    logger.error('Update test plan error:', error);
    next(error);
  }
};

// @desc    Delete test plan
// @route   DELETE /api/testplans/:id
// @access  Private (Admin, Manager)
exports.deleteTestPlan = async (req, res, next) => {
  try {
    const testPlan = await get('SELECT * FROM testPlans WHERE id = ?', [req.params.id]);

    if (!testPlan) {
      return res.status(404).json({
        success: false,
        message: 'Test plan not found',
      });
    }

    await run('DELETE FROM testPlans WHERE id = ?', [req.params.id]);

    logger.info(`Test plan deleted: ${testPlan.name} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Test plan deleted successfully',
    });
  } catch (error) {
    logger.error('Delete test plan error:', error);
    next(error);
  }
};
