const Milestone = require('../models/Milestone');
const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { logActivity } = require('../utils/activityLogger');

const getMilestones = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const { projectId } = req.query;

  const filter = { workspaceId };
  if (projectId) filter.projectId = projectId;

  const milestones = await Milestone.find(filter)
    .populate('projectId', 'name color')
    .sort({ dueDate: 1 });

  res.json({
    success: true,
    milestones,
  });
});

const createMilestone = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const { projectId, title, description, dueDate } = req.body;

  if (!projectId || !title || !dueDate) {
    throw new ApiError(400, 'Project, title, and due date are required');
  }

  const project = await Project.findOne({ _id: projectId, workspaceId });
  if (!project) {
    throw new ApiError(404, 'Project not found in this workspace');
  }

  const milestone = await Milestone.create({
    workspaceId,
    projectId,
    title: title.trim(),
    description: description?.trim() || '',
    dueDate,
  });

  await milestone.populate('projectId', 'name color');

  await logActivity({
    workspaceId,
    projectId,
    actorId: req.user._id,
    action: 'created_milestone',
    entityType: 'milestone',
    entityId: milestone._id,
    summary: `${req.user.name} added milestone "${milestone.title}"`,
  });

  res.status(201).json({
    success: true,
    milestone,
  });
});

const updateMilestone = asyncHandler(async (req, res) => {
  const { workspaceId, milestoneId } = req.params;
  const { title, description, dueDate, status } = req.body;

  const milestone = await Milestone.findOne({ _id: milestoneId, workspaceId });
  if (!milestone) {
    throw new ApiError(404, 'Milestone not found');
  }

  if (title !== undefined) milestone.title = title.trim();
  if (description !== undefined) milestone.description = description.trim();
  if (dueDate !== undefined) milestone.dueDate = dueDate;
  if (status !== undefined) milestone.status = status;

  await milestone.save();
  await milestone.populate('projectId', 'name color');

  res.json({
    success: true,
    milestone,
  });
});

const deleteMilestone = asyncHandler(async (req, res) => {
  const { workspaceId, milestoneId } = req.params;

  const milestone = await Milestone.findOne({ _id: milestoneId, workspaceId });
  if (!milestone) {
    throw new ApiError(404, 'Milestone not found');
  }

  await milestone.deleteOne();

  res.json({
    success: true,
    message: 'Milestone deleted',
  });
});

module.exports = {
  getMilestones,
  createMilestone,
  updateMilestone,
  deleteMilestone,
};
