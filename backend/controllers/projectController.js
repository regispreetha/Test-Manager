const { query, run, get } = require('../config/database');
const logger = require('../utils/logger');

// @desc    Get all projects
// @route   GET /api/projects
// @access  Private
exports.getProjects = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    let sql = `
      SELECT p.*, u.firstName || ' ' || u.lastName as createdByName
      FROM projects p
      LEFT JOIN users u ON p.createdBy = u.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      sql += ' AND p.status = ?';
      params.push(status);
    }

    if (search) {
      sql += ' AND (p.name LIKE ? OR p.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY p.createdAt DESC';

    const projects = await query(sql, params);

    res.json({
      success: true,
      count: projects.length,
      data: projects,
    });
  } catch (error) {
    logger.error('Get projects error:', error);
    next(error);
  }
};

// @desc    Get single project
// @route   GET /api/projects/:id
// @access  Private
exports.getProject = async (req, res, next) => {
  try {
    const project = await get(
      `SELECT p.*, u.firstName || ' ' || u.lastName as createdByName
       FROM projects p
       LEFT JOIN users u ON p.createdBy = u.id
       WHERE p.id = ?`,
      [req.params.id]
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Get project statistics
    const testCaseCount = await get('SELECT COUNT(*) as count FROM testCases WHERE projectId = ?', [req.params.id]);
    const requirementCount = await get('SELECT COUNT(*) as count FROM requirements WHERE projectId = ?', [req.params.id]);

    project.testCaseCount = testCaseCount.count;
    project.requirementCount = requirementCount.count;

    res.json({
      success: true,
      data: project,
    });
  } catch (error) {
    logger.error('Get project error:', error);
    next(error);
  }
};

// @desc    Create project
// @route   POST /api/projects
// @access  Private (Admin, Manager)
exports.createProject = async (req, res, next) => {
  try {
    const { name, description, status } = req.body;

    const result = await run(
      `INSERT INTO projects (name, description, status, createdBy)
       VALUES (?, ?, ?, ?)`,
      [name, description, status || 'active', req.user.id]
    );

    const project = await get('SELECT * FROM projects WHERE id = ?', [result.lastID]);

    logger.info(`Project created: ${name} by ${req.user.email}`);

    res.status(201).json({
      success: true,
      data: project,
    });
  } catch (error) {
    logger.error('Create project error:', error);
    next(error);
  }
};

// @desc    Update project
// @route   PUT /api/projects/:id
// @access  Private (Admin, Manager)
exports.updateProject = async (req, res, next) => {
  try {
    const { name, description, status } = req.body;

    const project = await get('SELECT * FROM projects WHERE id = ?', [req.params.id]);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    await run(
      `UPDATE projects
       SET name = ?, description = ?, status = ?, updatedAt = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [name, description, status, req.params.id]
    );

    const updatedProject = await get('SELECT * FROM projects WHERE id = ?', [req.params.id]);

    logger.info(`Project updated: ${name} by ${req.user.email}`);

    res.json({
      success: true,
      data: updatedProject,
    });
  } catch (error) {
    logger.error('Update project error:', error);
    next(error);
  }
};

// @desc    Delete project
// @route   DELETE /api/projects/:id
// @access  Private (Admin)
exports.deleteProject = async (req, res, next) => {
  try {
    const project = await get('SELECT * FROM projects WHERE id = ?', [req.params.id]);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    await run('DELETE FROM projects WHERE id = ?', [req.params.id]);

    logger.info(`Project deleted: ${project.name} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Project deleted successfully',
    });
  } catch (error) {
    logger.error('Delete project error:', error);
    next(error);
  }
};
