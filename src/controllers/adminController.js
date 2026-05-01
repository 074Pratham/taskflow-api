const User = require('../models/User');
const Task = require('../models/Task');
const { sendSuccess, sendError, sendPaginated } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * @route   GET /api/v1/admin/users
 * @access  Admin only
 */
const getAllUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, role, isActive } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      User.countDocuments(filter),
    ]);

    return sendPaginated(res, users, page, limit, total);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/v1/admin/users/:id/role
 * @access  Admin only
 */
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) {
      return sendError(res, 400, 'Role must be user or admin');
    }

    if (req.params.id === req.user._id.toString()) {
      return sendError(res, 400, 'Cannot change your own role');
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    );

    if (!user) return sendError(res, 404, 'User not found');
    logger.info(`Admin ${req.user.email} changed role of ${user.email} to ${role}`);
    return sendSuccess(res, 200, `User role updated to ${role}`, user);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/v1/admin/users/:id/status
 * @access  Admin only
 */
const toggleUserStatus = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return sendError(res, 400, 'Cannot deactivate your own account');
    }

    const user = await User.findById(req.params.id);
    if (!user) return sendError(res, 404, 'User not found');

    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });

    logger.info(`Admin ${req.user.email} ${user.isActive ? 'activated' : 'deactivated'} ${user.email}`);
    return sendSuccess(res, 200, `User ${user.isActive ? 'activated' : 'deactivated'}`, user);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/v1/admin/dashboard
 * @access  Admin only
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const [totalUsers, activeUsers, totalTasks, tasksByStatus] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      Task.countDocuments(),
      Task.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    return sendSuccess(res, 200, 'Dashboard stats', {
      users: { total: totalUsers, active: activeUsers },
      tasks: {
        total: totalTasks,
        byStatus: tasksByStatus.reduce((acc, s) => {
          acc[s._id] = s.count;
          return acc;
        }, {}),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllUsers, updateUserRole, toggleUserStatus, getDashboardStats };
