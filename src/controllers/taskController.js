const Task = require('../models/Task');
const { sendSuccess, sendError, sendPaginated } = require('../utils/response');
const logger = require('../utils/logger');

// ─── Create Task ──────────────────────────────────────────────────────────────

/**
 * @route   POST /api/v1/tasks
 * @access  Protected
 */
const createTask = async (req, res, next) => {
  try {
    const task = await Task.create({ ...req.body, owner: req.user._id });
    await task.populate('owner', 'name email');
    logger.info(`Task created: "${task.title}" by ${req.user.email}`);
    return sendSuccess(res, 201, 'Task created successfully', task);
  } catch (error) {
    next(error);
  }
};

// ─── Get All Tasks ────────────────────────────────────────────────────────────

/**
 * @route   GET /api/v1/tasks
 * @access  Protected (users see own; admins see all)
 */
const getTasks = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      priority,
      sortBy = 'createdAt',
      order = 'desc',
      search,
      archived = 'false',
    } = req.query;

    // Build filter
    const filter = {};

    // Admins see all tasks; regular users see only their own
    if (req.user.role !== 'admin') {
      filter.owner = req.user._id;
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    filter.isArchived = archived === 'true';

    // Full-text search
    if (search) {
      filter.$text = { $search: search };
    }

    const skip = (page - 1) * limit;
    const sortOrder = order === 'asc' ? 1 : -1;
    const sortOptions = { [sortBy]: sortOrder };

    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .populate('owner', 'name email')
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit)),
      Task.countDocuments(filter),
    ]);

    return sendPaginated(res, tasks, page, limit, total);
  } catch (error) {
    next(error);
  }
};

// ─── Get Single Task ──────────────────────────────────────────────────────────

/**
 * @route   GET /api/v1/tasks/:id
 * @access  Protected
 */
const getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id).populate('owner', 'name email');

    if (!task) return sendError(res, 404, 'Task not found');

    // Non-admins can only view their own tasks
    if (req.user.role !== 'admin' && task.owner._id.toString() !== req.user._id.toString()) {
      return sendError(res, 403, 'Not authorized to view this task');
    }

    return sendSuccess(res, 200, 'Task fetched', task);
  } catch (error) {
    next(error);
  }
};

// ─── Update Task ──────────────────────────────────────────────────────────────

/**
 * @route   PUT /api/v1/tasks/:id
 * @access  Protected (owner or admin)
 */
const updateTask = async (req, res, next) => {
  try {
    let task = await Task.findById(req.params.id);

    if (!task) return sendError(res, 404, 'Task not found');

    if (req.user.role !== 'admin' && task.owner.toString() !== req.user._id.toString()) {
      return sendError(res, 403, 'Not authorized to update this task');
    }

    // Prevent ownership transfer
    delete req.body.owner;

    task = await Task.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('owner', 'name email');

    logger.info(`Task updated: "${task.title}" by ${req.user.email}`);
    return sendSuccess(res, 200, 'Task updated successfully', task);
  } catch (error) {
    next(error);
  }
};

// ─── Delete Task ──────────────────────────────────────────────────────────────

/**
 * @route   DELETE /api/v1/tasks/:id
 * @access  Protected (owner or admin)
 */
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) return sendError(res, 404, 'Task not found');

    if (req.user.role !== 'admin' && task.owner.toString() !== req.user._id.toString()) {
      return sendError(res, 403, 'Not authorized to delete this task');
    }

    await task.deleteOne();
    logger.info(`Task deleted: "${task.title}" by ${req.user.email}`);
    return sendSuccess(res, 200, 'Task deleted successfully');
  } catch (error) {
    next(error);
  }
};

// ─── Archive Task ─────────────────────────────────────────────────────────────

/**
 * @route   PATCH /api/v1/tasks/:id/archive
 * @access  Protected (owner or admin)
 */
const archiveTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) return sendError(res, 404, 'Task not found');

    if (req.user.role !== 'admin' && task.owner.toString() !== req.user._id.toString()) {
      return sendError(res, 403, 'Not authorized');
    }

    task.isArchived = !task.isArchived;
    await task.save();

    return sendSuccess(
      res, 200,
      `Task ${task.isArchived ? 'archived' : 'unarchived'} successfully`,
      task
    );
  } catch (error) {
    next(error);
  }
};

// ─── Admin: Get All Users' Stats ──────────────────────────────────────────────

/**
 * @route   GET /api/v1/tasks/stats
 * @access  Admin only
 */
const getTaskStats = async (req, res, next) => {
  try {
    const stats = await Task.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          highPriority: {
            $sum: { $cond: [{ $eq: ['$priority', 'high'] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const priorityStats = await Task.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]);

    return sendSuccess(res, 200, 'Task statistics', { byStatus: stats, byPriority: priorityStats });
  } catch (error) {
    next(error);
  }
};

module.exports = { createTask, getTasks, getTask, updateTask, deleteTask, archiveTask, getTaskStats };
