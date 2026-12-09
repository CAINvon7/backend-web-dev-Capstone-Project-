const Task = require('../models/Task');
const Project = require('../models/Project');
const Comment = require('../models/Comment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { logActivity, notifyUsers } = require('../utils/activityLogger');

const getTasks = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const { projectId, status, priority, assigneeId, search } = req.query;

  const filter = { workspaceId };
  if (projectId) filter.projectId = projectId;
  if (status && status !== 'all') filter.status = status;
  if (priority && priority !== 'all') filter.priority = priority;
  if (assigneeId && assigneeId !== 'all') filter.assigneeIds = assigneeId;
  if (search && search.trim()) {
    filter.title = { $regex: search.trim(), $options: 'i' };
  }

  const tasks = await Task.find(filter)
    .populate('assigneeIds', 'name email avatarColor title')
    .populate('reporterId', 'name email avatarColor')
    .populate('projectId', 'name color')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    tasks,
  });
});

const getTaskById = asyncHandler(async (req, res) => {
  const { workspaceId, taskId } = req.params;

  const task = await Task.findOne({ _id: taskId, workspaceId })
    .populate('assigneeIds', 'name email avatarColor title')
    .populate('reporterId', 'name email avatarColor')
    .populate('projectId', 'name color');

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  const comments = await Comment.find({ taskId: task._id })
    .populate('userId', 'name email avatarColor title')
    .sort({ createdAt: 1 });

  res.json({
    success: true,
    task,
    comments,
  });
});

const createTask = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const {
    projectId,
    title,
    description,
    assigneeIds,
    priority,
    status,
    dueDate,
    labels,
    attachments,
  } = req.body;

  if (!projectId) {
    throw new ApiError(400, 'Project ID is required');
  }
  if (!title || title.trim().length < 2) {
    throw new ApiError(400, 'Task title must be at least 2 characters');
  }

  const project = await Project.findOne({ _id: projectId, workspaceId });
  if (!project) {
    throw new ApiError(404, 'Project not found in this workspace');
  }

  const task = await Task.create({
    workspaceId,
    projectId,
    title: title.trim(),
    description: description?.trim() || '',
    assigneeIds: Array.isArray(assigneeIds) ? assigneeIds : [],
    reporterId: req.user._id,
    priority: priority || 'medium',
    status: status || 'todo',
    dueDate: dueDate || null,
    labels: Array.isArray(labels) ? labels : [],
    attachments: Array.isArray(attachments) ? attachments : [],
  });

  await task.populate('assigneeIds', 'name email avatarColor title');
  await task.populate('reporterId', 'name email avatarColor');
  await task.populate('projectId', 'name color');

  await logActivity({
    workspaceId,
    projectId,
    actorId: req.user._id,
    action: 'created_task',
    entityType: 'task',
    entityId: task._id,
    summary: `${req.user.name} created task "${task.title}"`,
  });

  if (task.assigneeIds.length > 0) {
    await notifyUsers({
      userIds: task.assigneeIds.map((u) => u._id),
      workspaceId,
      actorId: req.user._id,
      type: 'assignment',
      message: `${req.user.name} assigned you to "${task.title}"`,
      link: `/projects/${projectId}`,
    });
  }

  res.status(201).json({
    success: true,
    task,
  });
});

const updateTask = asyncHandler(async (req, res) => {
  const { workspaceId, taskId } = req.params;
  const {
    title,
    description,
    assigneeIds,
    priority,
    status,
    dueDate,
    labels,
    attachments,
  } = req.body;

  const task = await Task.findOne({ _id: taskId, workspaceId });
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  const previousStatus = task.status;
  const previousAssignees = new Set(task.assigneeIds.map((id) => id.toString()));

  if (title !== undefined) {
    if (title.trim().length < 2) {
      throw new ApiError(400, 'Task title must be at least 2 characters');
    }
    task.title = title.trim();
  }
  if (description !== undefined) task.description = description.trim();
  if (Array.isArray(assigneeIds)) task.assigneeIds = assigneeIds;
  if (priority !== undefined) task.priority = priority;
  if (status !== undefined) task.status = status;
  if (dueDate !== undefined) task.dueDate = dueDate;
  if (Array.isArray(labels)) task.labels = labels;
  if (Array.isArray(attachments)) task.attachments = attachments;

  await task.save();
  await task.populate('assigneeIds', 'name email avatarColor title');
  await task.populate('reporterId', 'name email avatarColor');
  await task.populate('projectId', 'name color');

  if (status !== undefined && status !== previousStatus) {
    await logActivity({
      workspaceId,
      projectId: task.projectId._id,
      actorId: req.user._id,
      action: 'updated_task_status',
      entityType: 'task',
      entityId: task._id,
      summary: `${req.user.name} moved "${task.title}" to ${status.replace('_', ' ')}`,
    });

    await notifyUsers({
      userIds: [task.reporterId._id, ...task.assigneeIds.map((u) => u._id)],
      workspaceId,
      actorId: req.user._id,
      type: 'status_change',
      message: `${req.user.name} moved "${task.title}" to ${status.replace('_', ' ')}`,
      link: `/projects/${task.projectId._id}`,
    });
  } else {
    await logActivity({
      workspaceId,
      projectId: task.projectId._id,
      actorId: req.user._id,
      action: 'updated_task',
      entityType: 'task',
      entityId: task._id,
      summary: `${req.user.name} updated task "${task.title}"`,
    });
  }

  if (Array.isArray(assigneeIds)) {
    const newlyAssigned = assigneeIds.filter(
      (id) => !previousAssignees.has(id.toString())
    );
    if (newlyAssigned.length > 0) {
      await notifyUsers({
        userIds: newlyAssigned,
        workspaceId,
        actorId: req.user._id,
        type: 'assignment',
        message: `${req.user.name} assigned you to "${task.title}"`,
        link: `/projects/${task.projectId._id}`,
      });
    }
  }

  res.json({
    success: true,
    task,
  });
});

const deleteTask = asyncHandler(async (req, res) => {
  const { workspaceId, taskId } = req.params;

  const task = await Task.findOne({ _id: taskId, workspaceId });
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  const isPrivileged = ['admin', 'manager'].includes(req.workspaceMember.role);
  const isReporter = task.reporterId.toString() === req.user._id.toString();

  if (!isPrivileged && !isReporter) {
    throw new ApiError(403, 'Only admins, managers, or the task creator can delete this task');
  }

  await Comment.deleteMany({ taskId: task._id });
  await task.deleteOne();

  await logActivity({
    workspaceId,
    projectId: task.projectId,
    actorId: req.user._id,
    action: 'deleted_task',
    entityType: 'task',
    entityId: task._id,
    summary: `${req.user.name} deleted task "${task.title}"`,
  });

  res.json({
    success: true,
    message: 'Task deleted successfully',
  });
});

const addComment = asyncHandler(async (req, res) => {
  const { workspaceId, taskId } = req.params;
  const { body } = req.body;

  if (!body || !body.trim()) {
    throw new ApiError(400, 'Comment body cannot be empty');
  }

  const task = await Task.findOne({ _id: taskId, workspaceId });
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  const comment = await Comment.create({
    taskId: task._id,
    userId: req.user._id,
    body: body.trim(),
  });

  await comment.populate('userId', 'name email avatarColor title');

  await logActivity({
    workspaceId,
    projectId: task.projectId,
    actorId: req.user._id,
    action: 'commented_on_task',
    entityType: 'comment',
    entityId: comment._id,
    summary: `${req.user.name} commented on "${task.title}"`,
  });

  await notifyUsers({
    userIds: [task.reporterId, ...task.assigneeIds],
    workspaceId,
    actorId: req.user._id,
    type: 'comment',
    message: `${req.user.name} commented on "${task.title}"`,
    link: `/projects/${task.projectId}`,
  });

  res.status(201).json({
    success: true,
    comment,
  });
});

const deleteComment = asyncHandler(async (req, res) => {
  const { taskId, commentId } = req.params;

  const comment = await Comment.findOne({ _id: commentId, taskId });
  if (!comment) {
    throw new ApiError(404, 'Comment not found');
  }

  const isAuthor = comment.userId.toString() === req.user._id.toString();
  const isAdmin = req.workspaceMember.role === 'admin';

  if (!isAuthor && !isAdmin) {
    throw new ApiError(403, 'You can only delete your own comments');
  }

  await comment.deleteOne();

  res.json({
    success: true,
    message: 'Comment deleted',
  });
});

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  addComment,
  deleteComment,
};
