const { query, run, get } = require('../config/database');
const logger = require('../utils/logger');

// @desc    Get all requirements
// @route   GET /api/requirements
// @access  Private
exports.getRequirements = async (req, res, next) => {
  try {
    const { projectId, type, priority, status } = req.query;
    let sql = `
      SELECT r.*, p.name as projectName, u.firstName || ' ' || u.lastName as createdByName
      FROM requirements r
      LEFT JOIN projects p ON r.projectId = p.id
      LEFT JOIN users u ON r.createdBy = u.id
      WHERE 1=1
    `;
    const params = [];

    if (projectId) {
      sql += ' AND r.projectId = ?';
      params.push(projectId);
    }

    if (type) {
      sql += ' AND r.type = ?';
      params.push(type);
    }

    if (priority) {
      sql += ' AND r.priority = ?';
      params.push(priority);
    }

    if (status) {
      sql += ' AND r.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY r.createdAt DESC';

    const requirements = await query(sql, params);

    res.json({
      success: true,
      count: requirements.length,
      data: requirements,
    });
  } catch (error) {
    logger.error('Get requirements error:', error);
    next(error);
  }
};

// @desc    Get single requirement
// @route   GET /api/requirements/:id
// @access  Private
exports.getRequirement = async (req, res, next) => {
  try {
    const requirement = await get(
      `SELECT r.*, p.name as projectName, u.firstName || ' ' || u.lastName as createdByName
       FROM requirements r
       LEFT JOIN projects p ON r.projectId = p.id
       LEFT JOIN users u ON r.createdBy = u.id
       WHERE r.id = ?`,
      [req.params.id]
    );

    if (!requirement) {
      return res.status(404).json({
        success: false,
        message: 'Requirement not found',
      });
    }

    // Get linked test cases
    const testCases = await query(
      'SELECT * FROM testCases WHERE requirementId = ?',
      [req.params.id]
    );

    requirement.testCases = testCases;
    requirement.testCaseCount = testCases.length;

    res.json({
      success: true,
      data: requirement,
    });
  } catch (error) {
    logger.error('Get requirement error:', error);
    next(error);
  }
};

// @desc    Create requirement
// @route   POST /api/requirements
// @access  Private (Admin, Manager)
exports.createRequirement = async (req, res, next) => {
  try {
    const { projectId, title, description, type, priority, status, externalId } = req.body;

    const result = await run(
      `INSERT INTO requirements (projectId, title, description, type, priority, status, externalId, createdBy)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [projectId, title, description, type, priority, status || 'draft', externalId, req.user.id]
    );

    const requirement = await get('SELECT * FROM requirements WHERE id = ?', [result.lastID]);

    logger.info(`Requirement created: ${title} by ${req.user.email}`);

    res.status(201).json({
      success: true,
      data: requirement,
    });
  } catch (error) {
    logger.error('Create requirement error:', error);
    next(error);
  }
};

// @desc    Update requirement
// @route   PUT /api/requirements/:id
// @access  Private (Admin, Manager)
exports.updateRequirement = async (req, res, next) => {
  try {
    const requirement = await get('SELECT * FROM requirements WHERE id = ?', [req.params.id]);

    if (!requirement) {
      return res.status(404).json({
        success: false,
        message: 'Requirement not found',
      });
    }

    const { title, description, type, priority, status, externalId } = req.body;

    await run(
      `UPDATE requirements
       SET title = ?, description = ?, type = ?, priority = ?, status = ?, externalId = ?,
           updatedAt = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [title, description, type, priority, status, externalId, req.params.id]
    );

    const updatedRequirement = await get('SELECT * FROM requirements WHERE id = ?', [req.params.id]);

    logger.info(`Requirement updated: ${title} by ${req.user.email}`);

    res.json({
      success: true,
      data: updatedRequirement,
    });
  } catch (error) {
    logger.error('Update requirement error:', error);
    next(error);
  }
};

// @desc    Delete requirement
// @route   DELETE /api/requirements/:id
// @access  Private (Admin)
exports.deleteRequirement = async (req, res, next) => {
  try {
    const requirement = await get('SELECT * FROM requirements WHERE id = ?', [req.params.id]);

    if (!requirement) {
      return res.status(404).json({
        success: false,
        message: 'Requirement not found',
      });
    }

    await run('DELETE FROM requirements WHERE id = ?', [req.params.id]);

    logger.info(`Requirement deleted: ${requirement.title} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Requirement deleted successfully',
    });
  } catch (error) {
    logger.error('Delete requirement error:', error);
    next(error);
  }
};

// @desc    Get traceability matrix
// @route   GET /api/requirements/traceability/:projectId
// @access  Private
exports.getTraceabilityMatrix = async (req, res, next) => {
  try {
    const matrix = await query(
      `SELECT r.id as requirementId, r.title as requirementTitle, r.externalId,
              COUNT(tc.id) as testCaseCount,
              SUM(CASE WHEN e.status = 'passed' THEN 1 ELSE 0 END) as passedTests,
              SUM(CASE WHEN e.status = 'failed' THEN 1 ELSE 0 END) as failedTests
       FROM requirements r
       LEFT JOIN testCases tc ON r.id = tc.requirementId
       LEFT JOIN testExecutions e ON tc.id = e.testCaseId
       WHERE r.projectId = ?
       GROUP BY r.id, r.title, r.externalId
       ORDER BY r.id`,
      [req.params.projectId]
    );

    res.json({
      success: true,
      data: matrix,
    });
  } catch (error) {
    logger.error('Get traceability matrix error:', error);
    next(error);
  }
};
