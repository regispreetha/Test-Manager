const { query, run, get } = require('../config/database');
const bcrypt = require('bcryptjs');
const logger = require('../utils/logger');

// @desc    Get all users
// @route   GET /api/users
// @access  Private (Admin)
exports.getUsers = async (req, res, next) => {
  try {
    const users = await query(
      'SELECT id, email, firstName, lastName, role, isActive, createdAt FROM users ORDER BY createdAt DESC'
    );

    res.json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    logger.error('Get users error:', error);
    next(error);
  }
};

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private (Admin)
exports.getUser = async (req, res, next) => {
  try {
    const user = await get(
      'SELECT id, email, firstName, lastName, role, isActive, createdAt FROM users WHERE id = ?',
      [req.params.id]
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    logger.error('Get user error:', error);
    next(error);
  }
};

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private (Admin)
exports.updateUser = async (req, res, next) => {
  try {
    const user = await get('SELECT * FROM users WHERE id = ?', [req.params.id]);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const { firstName, lastName, role, isActive } = req.body;

    await run(
      `UPDATE users
       SET firstName = ?, lastName = ?, role = ?, isActive = ?, updatedAt = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [firstName, lastName, role, isActive, req.params.id]
    );

    const updatedUser = await get(
      'SELECT id, email, firstName, lastName, role, isActive, createdAt FROM users WHERE id = ?',
      [req.params.id]
    );

    logger.info(`User updated: ${updatedUser.email} by ${req.user.email}`);

    res.json({
      success: true,
      data: updatedUser,
    });
  } catch (error) {
    logger.error('Update user error:', error);
    next(error);
  }
};

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private (Admin)
exports.deleteUser = async (req, res, next) => {
  try {
    // Prevent deleting yourself
    if (req.params.id == req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account',
      });
    }

    const user = await get('SELECT * FROM users WHERE id = ?', [req.params.id]);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    await run('DELETE FROM users WHERE id = ?', [req.params.id]);

    logger.info(`User deleted: ${user.email} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    logger.error('Delete user error:', error);
    next(error);
  }
};

// @desc    Update user profile (self)
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = async (req, res, next) => {
  try {
    const { firstName, lastName } = req.body;

    await run(
      `UPDATE users
       SET firstName = ?, lastName = ?, updatedAt = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [firstName, lastName, req.user.id]
    );

    const updatedUser = await get(
      'SELECT id, email, firstName, lastName, role, isActive, createdAt FROM users WHERE id = ?',
      [req.user.id]
    );

    logger.info(`Profile updated by ${req.user.email}`);

    res.json({
      success: true,
      data: updatedUser,
    });
  } catch (error) {
    logger.error('Update profile error:', error);
    next(error);
  }
};
