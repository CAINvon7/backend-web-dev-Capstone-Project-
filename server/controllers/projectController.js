const Project = require('../models/Project');
const Task = require('../models/Task');
const Milestone = require('../models/Milestone');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { logActivity, notifyUsers } = require('../utils/activityLogger');

const getProjects = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const { status, search } = req.query;

  const filter = { workspaceId };
  if (status && status !== 'all') {
    filter.status = status;
  }
  if (search && search.trim()) {
    filter.name = { $regex: search.trim(), $options: 'i' };
  }

  const projects = await Project.find(filter)
    .populate('ownerId', 'name email avatarColor')
    .populate('members', 'name email avatarColor title')
    .sort({ createdAt: -1 });

  const projectIds = projects.map((p) => p._id);
  const taskStats = await Task.aggregate([
    { $match: { projectId: { $in: projectIds } } },
    {
      $group: {
        _id: '$projectId',
        total: { $sum: 1 },
        done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
      },
    },
  ]);

  const statsMap = new Map(taskStats.map((s) => [s._id.toString(), s]));

  const enriched = projects.map((p) => {
    const stats = statsMap.get(p._id.toString()) || { total: 0, done: 0 };
    return {
      ...p.toObject(),
      taskCount: stats.total,
      completedTaskCount: stats.done,
      progress: stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0,
    };
  });

  res.json({
    success: true,
    projects: enriched,
  });
});

const getProjectById = asyncHandler(async (req, res) => {
  const { workspaceId, projectId } = req.params;

  const project = await Project.findOne({ _id: projectId, workspaceId })
    .populate('ownerId', 'name email avatarColor title')
    .populate('members', 'name email avatarColor title');

  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  res.json({
    success: true,
    project,
  });
});

const createProject = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const { name, description, members, startDate, endDate, color } = req.body;

  if (!name || name.trim().length < 2) {
    throw new ApiError(400, 'Project name must be at least 2 characters');
  }

  const memberSet = new Set([
    req.user._id.toString(),
    ...(Array.isArray(members) ? members.map((m) => m.toString()) : []),
  ]);

  const project = await Project.create({
    workspaceId,
    name: name.trim(),
    description: description?.trim() || '',
    ownerId: req.user._id,
    members: Array.from(memberSet),
    startDate: startDate || Date.now(),
    endDate: endDate || null,
    color: color || '#6366f1',
  });

  await project.populate('ownerId', 'name email avatarColor');
  await project.populate('members', 'name email avatarColor title');

  await logActivity({
    workspaceId,
    projectId: project._id,
    actorId: req.user._id,
    action: 'created_project',
    entityType: 'project',
    entityId: project._id,
    summary: `${req.user.name} created project "${project.name}"`,
  });

  await notifyUsers({
    userIds: project.members.map((m) => m._id),
    workspaceId,
    actorId: req.user._id,
    type: 'project',
    message: `${req.user.name} added you to project "${project.name}"`,
    link: `/projects/${project._id}`,
  });

  res.status(201).json({
    success: true,
    project: {
      ...project.toObject(),
      taskCount: 0,
      completedTaskCount: 0,
      progress: 0,
    },
  });
});

const updateProject = asyncHandler(async (req, res) => {
  const { workspaceId, projectId } = req.params;
  const { name, description, members, startDate, endDate, status, color } = req.body;

  const project = await Project.findOne({ _id: projectId, workspaceId });
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  if (name !== undefined) {
    if (name.trim().length < 2) {
      throw new ApiError(400, 'Project name must be at least 2 characters');
    }
    project.name = name.trim();
  }
  if (description !== undefined) project.description = description.trim();
  if (Array.isArray(members)) project.members = members;
  if (startDate !== undefined) project.startDate = startDate;
  if (endDate !== undefined) project.endDate = endDate;
  if (status !== undefined) project.status = status;
  if (color !== undefined) project.color = color;

  await project.save();
  await project.populate('ownerId', 'name email avatarColor');
  await project.populate('members', 'name email avatarColor title');

  await logActivity({
    workspaceId,
    projectId: project._id,
    actorId: req.user._id,
    action: 'updated_project',
    entityType: 'project',
    entityId: project._id,
    summary: `${req.user.name} updated project "${project.name}" (${project.status})`,
  });

  res.json({
    success: true,
    project,
  });
});

const deleteProject = asyncHandler(async (req, res) => {
  const { workspaceId, projectId } = req.params;

  const project = await Project.findOne({ _id: projectId, workspaceId });
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  await Task.deleteMany({ projectId: project._id });
  await Milestone.deleteMany({ projectId: project._id });
  await project.deleteOne();

  await logActivity({
    workspaceId,
    actorId: req.user._id,
    action: 'deleted_project',
    entityType: 'project',
    entityId: project._id,
    summary: `${req.user.name} deleted project "${project.name}"`,
  });

  res.json({
    success: true,
    message: 'Project and its tasks were deleted',
  });
});

module.exports = {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
};
