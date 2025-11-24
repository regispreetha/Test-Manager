const { query, run, get } = require('../config/database');
const logger = require('../utils/logger');

// @desc    Get all test cases
// @route   GET /api/testcases
// @access  Private
exports.getTestCases = async (req, res, next) => {
  try {
    const { projectId, priority, type, automationStatus, search } = req.query;
    let sql = `
      SELECT tc.*, p.name as projectName, r.title as requirementTitle,
             u.firstName || ' ' || u.lastName as createdByName
      FROM testCases tc
      LEFT JOIN projects p ON tc.projectId = p.id
      LEFT JOIN requirements r ON tc.requirementId = r.id
      LEFT JOIN users u ON tc.createdBy = u.id
      WHERE 1=1
    `;
    const params = [];

    if (projectId) {
      sql += ' AND tc.projectId = ?';
      params.push(projectId);
    }

    if (priority) {
      sql += ' AND tc.priority = ?';
      params.push(priority);
    }

    if (type) {
      sql += ' AND tc.type = ?';
      params.push(type);
    }

    if (automationStatus) {
      sql += ' AND tc.automationStatus = ?';
      params.push(automationStatus);
    }

    if (search) {
      sql += ' AND (tc.title LIKE ? OR tc.description LIKE ? OR tc.tags LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY tc.createdAt DESC';

    const testCases = await query(sql, params);

    res.json({
      success: true,
      count: testCases.length,
      data: testCases,
    });
  } catch (error) {
    logger.error('Get test cases error:', error);
    next(error);
  }
};

// @desc    Get single test case
// @route   GET /api/testcases/:id
// @access  Private
exports.getTestCase = async (req, res, next) => {
  try {
    const testCase = await get(
      `SELECT tc.*, p.name as projectName, r.title as requirementTitle,
              u.firstName || ' ' || u.lastName as createdByName
       FROM testCases tc
       LEFT JOIN projects p ON tc.projectId = p.id
       LEFT JOIN requirements r ON tc.requirementId = r.id
       LEFT JOIN users u ON tc.createdBy = u.id
       WHERE tc.id = ?`,
      [req.params.id]
    );

    if (!testCase) {
      return res.status(404).json({
        success: false,
        message: 'Test case not found',
      });
    }

    // Get execution history
    const executions = await query(
      `SELECT e.*, u.firstName || ' ' || u.lastName as executedByName
       FROM testExecutions e
       LEFT JOIN users u ON e.executedBy = u.id
       WHERE e.testCaseId = ?
       ORDER BY e.executedAt DESC
       LIMIT 10`,
      [req.params.id]
    );

    testCase.executions = executions;

    res.json({
      success: true,
      data: testCase,
    });
  } catch (error) {
    logger.error('Get test case error:', error);
    next(error);
  }
};

// @desc    Create test case
// @route   POST /api/testcases
// @access  Private
exports.createTestCase = async (req, res, next) => {
  try {
    const {
      projectId,
      title,
      description,
      preconditions,
      steps,
      expectedResults,
      priority,
      severity,
      type,
      automationStatus,
      tags,
      estimatedTime,
      requirementId,
    } = req.body;

    const result = await run(
      `INSERT INTO testCases (
        projectId, title, description, preconditions, steps, expectedResults,
        priority, severity, type, automationStatus, tags, estimatedTime,
        requirementId, createdBy
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        projectId,
        title,
        description,
        preconditions,
        steps,
        expectedResults,
        priority,
        severity,
        type,
        automationStatus,
        tags,
        estimatedTime,
        requirementId,
        req.user.id,
      ]
    );

    const testCase = await get('SELECT * FROM testCases WHERE id = ?', [result.lastID]);

    logger.info(`Test case created: ${title} by ${req.user.email}`);

    res.status(201).json({
      success: true,
      data: testCase,
    });
  } catch (error) {
    logger.error('Create test case error:', error);
    next(error);
  }
};

// @desc    Update test case
// @route   PUT /api/testcases/:id
// @access  Private
exports.updateTestCase = async (req, res, next) => {
  try {
    const testCase = await get('SELECT * FROM testCases WHERE id = ?', [req.params.id]);

    if (!testCase) {
      return res.status(404).json({
        success: false,
        message: 'Test case not found',
      });
    }

    // Save to history before updating
    await run(
      `INSERT INTO testCaseHistory (
        testCaseId, version, title, description, preconditions, steps, expectedResults,
        priority, severity, type, automationStatus, tags, estimatedTime, modifiedBy
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        testCase.id,
        testCase.version,
        testCase.title,
        testCase.description,
        testCase.preconditions,
        testCase.steps,
        testCase.expectedResults,
        testCase.priority,
        testCase.severity,
        testCase.type,
        testCase.automationStatus,
        testCase.tags,
        testCase.estimatedTime,
        req.user.id,
      ]
    );

    const {
      title,
      description,
      preconditions,
      steps,
      expectedResults,
      priority,
      severity,
      type,
      automationStatus,
      tags,
      estimatedTime,
      requirementId,
    } = req.body;

    await run(
      `UPDATE testCases
       SET title = ?, description = ?, preconditions = ?, steps = ?, expectedResults = ?,
           priority = ?, severity = ?, type = ?, automationStatus = ?, tags = ?,
           estimatedTime = ?, requirementId = ?, version = version + 1,
           updatedAt = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        title,
        description,
        preconditions,
        steps,
        expectedResults,
        priority,
        severity,
        type,
        automationStatus,
        tags,
        estimatedTime,
        requirementId,
        req.params.id,
      ]
    );

    const updatedTestCase = await get('SELECT * FROM testCases WHERE id = ?', [req.params.id]);

    logger.info(`Test case updated: ${title} by ${req.user.email}`);

    res.json({
      success: true,
      data: updatedTestCase,
    });
  } catch (error) {
    logger.error('Update test case error:', error);
    next(error);
  }
};

// @desc    Delete test case
// @route   DELETE /api/testcases/:id
// @access  Private (Admin, Manager)
exports.deleteTestCase = async (req, res, next) => {
  try {
    const testCase = await get('SELECT * FROM testCases WHERE id = ?', [req.params.id]);

    if (!testCase) {
      return res.status(404).json({
        success: false,
        message: 'Test case not found',
      });
    }

    await run('DELETE FROM testCases WHERE id = ?', [req.params.id]);

    logger.info(`Test case deleted: ${testCase.title} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Test case deleted successfully',
    });
  } catch (error) {
    logger.error('Delete test case error:', error);
    next(error);
  }
};

// @desc    Bulk delete test cases
// @route   POST /api/testcases/bulk-delete
// @access  Private (Admin, Manager)
exports.bulkDeleteTestCases = async (req, res, next) => {
  try {
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of test case IDs',
      });
    }

    const placeholders = ids.map(() => '?').join(',');
    await run(`DELETE FROM testCases WHERE id IN (${placeholders})`, ids);

    logger.info(`Bulk deleted ${ids.length} test cases by ${req.user.email}`);

    res.json({
      success: true,
      message: `${ids.length} test cases deleted successfully`,
    });
  } catch (error) {
    logger.error('Bulk delete test cases error:', error);
    next(error);
  }
};

// @desc    Get test case history
// @route   GET /api/testcases/:id/history
// @access  Private
exports.getTestCaseHistory = async (req, res, next) => {
  try {
    const history = await query(
      `SELECT h.*, u.firstName || ' ' || u.lastName as modifiedByName
       FROM testCaseHistory h
       LEFT JOIN users u ON h.modifiedBy = u.id
       WHERE h.testCaseId = ?
       ORDER BY h.version DESC`,
      [req.params.id]
    );

    res.json({
      success: true,
      count: history.length,
      data: history,
    });
  } catch (error) {
    logger.error('Get test case history error:', error);
    next(error);
  }
};
