const { query, run, get } = require('../config/database');
const logger = require('../utils/logger');

// @desc    Get all test suites
// @route   GET /api/testsuites
// @access  Private
exports.getTestSuites = async (req, res, next) => {
  try {
    const { projectId } = req.query;
    let sql = `
      SELECT ts.*, p.name as projectName, u.firstName || ' ' || u.lastName as createdByName
      FROM testSuites ts
      LEFT JOIN projects p ON ts.projectId = p.id
      LEFT JOIN users u ON ts.createdBy = u.id
      WHERE 1=1
    `;
    const params = [];

    if (projectId) {
      sql += ' AND ts.projectId = ?';
      params.push(projectId);
    }

    sql += ' ORDER BY ts.createdAt DESC';

    const testSuites = await query(sql, params);

    // Get test case count for each suite
    for (const suite of testSuites) {
      const count = await get(
        'SELECT COUNT(*) as count FROM testSuiteTestCases WHERE testSuiteId = ?',
        [suite.id]
      );
      suite.testCaseCount = count.count;
    }

    res.json({
      success: true,
      count: testSuites.length,
      data: testSuites,
    });
  } catch (error) {
    logger.error('Get test suites error:', error);
    next(error);
  }
};

// @desc    Get single test suite
// @route   GET /api/testsuites/:id
// @access  Private
exports.getTestSuite = async (req, res, next) => {
  try {
    const testSuite = await get(
      `SELECT ts.*, p.name as projectName, u.firstName || ' ' || u.lastName as createdByName
       FROM testSuites ts
       LEFT JOIN projects p ON ts.projectId = p.id
       LEFT JOIN users u ON ts.createdBy = u.id
       WHERE ts.id = ?`,
      [req.params.id]
    );

    if (!testSuite) {
      return res.status(404).json({
        success: false,
        message: 'Test suite not found',
      });
    }

    // Get test cases in this suite
    const testCases = await query(
      `SELECT tc.*, tstc.orderIndex
       FROM testCases tc
       INNER JOIN testSuiteTestCases tstc ON tc.id = tstc.testCaseId
       WHERE tstc.testSuiteId = ?
       ORDER BY tstc.orderIndex`,
      [req.params.id]
    );

    testSuite.testCases = testCases;

    res.json({
      success: true,
      data: testSuite,
    });
  } catch (error) {
    logger.error('Get test suite error:', error);
    next(error);
  }
};

// @desc    Create test suite
// @route   POST /api/testsuites
// @access  Private (Admin, Manager)
exports.createTestSuite = async (req, res, next) => {
  try {
    const { projectId, name, description, testCaseIds } = req.body;

    const result = await run(
      `INSERT INTO testSuites (projectId, name, description, createdBy)
       VALUES (?, ?, ?, ?)`,
      [projectId, name, description, req.user.id]
    );

    const testSuiteId = result.lastID;

    // Add test cases to suite
    if (testCaseIds && Array.isArray(testCaseIds) && testCaseIds.length > 0) {
      for (let i = 0; i < testCaseIds.length; i++) {
        await run(
          `INSERT INTO testSuiteTestCases (testSuiteId, testCaseId, orderIndex)
           VALUES (?, ?, ?)`,
          [testSuiteId, testCaseIds[i], i + 1]
        );
      }
    }

    const testSuite = await get('SELECT * FROM testSuites WHERE id = ?', [testSuiteId]);

    logger.info(`Test suite created: ${name} by ${req.user.email}`);

    res.status(201).json({
      success: true,
      data: testSuite,
    });
  } catch (error) {
    logger.error('Create test suite error:', error);
    next(error);
  }
};

// @desc    Update test suite
// @route   PUT /api/testsuites/:id
// @access  Private (Admin, Manager)
exports.updateTestSuite = async (req, res, next) => {
  try {
    const testSuite = await get('SELECT * FROM testSuites WHERE id = ?', [req.params.id]);

    if (!testSuite) {
      return res.status(404).json({
        success: false,
        message: 'Test suite not found',
      });
    }

    const { name, description, testCaseIds } = req.body;

    await run(
      `UPDATE testSuites
       SET name = ?, description = ?, updatedAt = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [name, description, req.params.id]
    );

    // Update test cases in suite if provided
    if (testCaseIds && Array.isArray(testCaseIds)) {
      // Remove existing associations
      await run('DELETE FROM testSuiteTestCases WHERE testSuiteId = ?', [req.params.id]);

      // Add new associations
      for (let i = 0; i < testCaseIds.length; i++) {
        await run(
          `INSERT INTO testSuiteTestCases (testSuiteId, testCaseId, orderIndex)
           VALUES (?, ?, ?)`,
          [req.params.id, testCaseIds[i], i + 1]
        );
      }
    }

    const updatedTestSuite = await get('SELECT * FROM testSuites WHERE id = ?', [req.params.id]);

    logger.info(`Test suite updated: ${name} by ${req.user.email}`);

    res.json({
      success: true,
      data: updatedTestSuite,
    });
  } catch (error) {
    logger.error('Update test suite error:', error);
    next(error);
  }
};

// @desc    Delete test suite
// @route   DELETE /api/testsuites/:id
// @access  Private (Admin, Manager)
exports.deleteTestSuite = async (req, res, next) => {
  try {
    const testSuite = await get('SELECT * FROM testSuites WHERE id = ?', [req.params.id]);

    if (!testSuite) {
      return res.status(404).json({
        success: false,
        message: 'Test suite not found',
      });
    }

    await run('DELETE FROM testSuites WHERE id = ?', [req.params.id]);

    logger.info(`Test suite deleted: ${testSuite.name} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Test suite deleted successfully',
    });
  } catch (error) {
    logger.error('Delete test suite error:', error);
    next(error);
  }
};

// @desc    Add test case to suite
// @route   POST /api/testsuites/:id/testcases/:testCaseId
// @access  Private (Admin, Manager)
exports.addTestCaseToSuite = async (req, res, next) => {
  try {
    const { id, testCaseId } = req.params;

    // Check if already exists
    const existing = await get(
      'SELECT * FROM testSuiteTestCases WHERE testSuiteId = ? AND testCaseId = ?',
      [id, testCaseId]
    );

    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Test case already in suite',
      });
    }

    // Get max order index
    const maxOrder = await get(
      'SELECT COALESCE(MAX(orderIndex), 0) as maxOrder FROM testSuiteTestCases WHERE testSuiteId = ?',
      [id]
    );

    await run(
      `INSERT INTO testSuiteTestCases (testSuiteId, testCaseId, orderIndex)
       VALUES (?, ?, ?)`,
      [id, testCaseId, maxOrder.maxOrder + 1]
    );

    logger.info(`Test case ${testCaseId} added to suite ${id} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Test case added to suite successfully',
    });
  } catch (error) {
    logger.error('Add test case to suite error:', error);
    next(error);
  }
};

// @desc    Remove test case from suite
// @route   DELETE /api/testsuites/:id/testcases/:testCaseId
// @access  Private (Admin, Manager)
exports.removeTestCaseFromSuite = async (req, res, next) => {
  try {
    const { id, testCaseId } = req.params;

    await run('DELETE FROM testSuiteTestCases WHERE testSuiteId = ? AND testCaseId = ?', [
      id,
      testCaseId,
    ]);

    logger.info(`Test case ${testCaseId} removed from suite ${id} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Test case removed from suite successfully',
    });
  } catch (error) {
    logger.error('Remove test case from suite error:', error);
    next(error);
  }
};
