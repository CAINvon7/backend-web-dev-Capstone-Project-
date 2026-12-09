const crypto = require('crypto');
const Workspace = require('../models/Workspace');
const WorkspaceMember = require('../models/WorkspaceMember');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { logActivity } = require('../utils/activityLogger');

const getMyWorkspaces = asyncHandler(async (req, res) => {
  const memberships = await WorkspaceMember.find({ userId: req.user._id })
    .populate('workspaceId')
    .sort({ createdAt: -1 });

  const workspaces = memberships
    .filter((m) => m.workspaceId)
    .map((m) => ({
      ...m.workspaceId.toObject(),
      myRole: m.role,
    }));

  res.json({
    success: true,
    workspaces,
  });
});

const createWorkspace = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  if (!name || name.trim().length < 2) {
    throw new ApiError(400, 'Workspace name must be at least 2 characters');
  }

  const workspace = await Workspace.create({
    name: name.trim(),
    description: description?.trim() || '',
    ownerId: req.user._id,
  });

  await WorkspaceMember.create({
    workspaceId: workspace._id,
    userId: req.user._id,
    role: 'admin',
  });

  await logActivity({
    workspaceId: workspace._id,
    actorId: req.user._id,
    action: 'created_workspace',
    entityType: 'workspace',
    entityId: workspace._id,
    summary: `${req.user.name} created workspace "${workspace.name}"`,
  });

  res.status(201).json({
    success: true,
    workspace: { ...workspace.toObject(), myRole: 'admin' },
  });
});

const joinWorkspace = asyncHandler(async (req, res) => {
  const { inviteCode } = req.body;
  if (!inviteCode || !inviteCode.trim()) {
    throw new ApiError(400, 'Invite code is required');
  }

  const workspace = await Workspace.findOne({
    inviteCode: inviteCode.trim().toUpperCase(),
  });
  if (!workspace) {
    throw new ApiError(404, 'Invalid invite code. Workspace not found.');
  }

  const existing = await WorkspaceMember.findOne({
    workspaceId: workspace._id,
    userId: req.user._id,
  });
  if (existing) {
    throw new ApiError(409, 'You are already a member of this workspace');
  }

  await WorkspaceMember.create({
    workspaceId: workspace._id,
    userId: req.user._id,
    role: 'member',
  });

  await logActivity({
    workspaceId: workspace._id,
    actorId: req.user._id,
    action: 'joined_workspace',
    entityType: 'member',
    entityId: req.user._id,
    summary: `${req.user.name} joined the workspace`,
  });

  res.status(201).json({
    success: true,
    workspace: { ...workspace.toObject(), myRole: 'member' },
  });
});

const getWorkspaceDetails = asyncHandler(async (req, res) => {
  const workspace = await Workspace.findById(req.params.workspaceId);
  if (!workspace) {
    throw new ApiError(404, 'Workspace not found');
  }

  const members = await WorkspaceMember.find({ workspaceId: workspace._id })
    .populate('userId', 'name email title avatarColor')
    .sort({ createdAt: 1 });

  res.json({
    success: true,
    workspace: {
      ...workspace.toObject(),
      myRole: req.workspaceMember.role,
    },
    members: members
      .filter((m) => m.userId)
      .map((m) => ({
        _id: m._id,
        role: m.role,
        joinedAt: m.createdAt,
        user: m.userId,
      })),
  });
});

const updateWorkspaceMemberRole = asyncHandler(async (req, res) => {
  const { memberId } = req.params;
  const { role } = req.body;

  if (!['admin', 'manager', 'member'].includes(role)) {
    throw new ApiError(400, 'Role must be admin, manager, or member');
  }

  const member = await WorkspaceMember.findOne({
    _id: memberId,
    workspaceId: req.params.workspaceId,
  }).populate('userId', 'name');

  if (!member) {
    throw new ApiError(404, 'Workspace member not found');
  }

  member.role = role;
  await member.save();

  await logActivity({
    workspaceId: req.params.workspaceId,
    actorId: req.user._id,
    action: 'updated_member_role',
    entityType: 'member',
    entityId: member.userId._id,
    summary: `${req.user.name} changed ${member.userId.name}'s role to ${role}`,
  });

  res.json({
    success: true,
    member,
  });
});

const removeWorkspaceMember = asyncHandler(async (req, res) => {
  const { memberId } = req.params;

  const member = await WorkspaceMember.findOne({
    _id: memberId,
    workspaceId: req.params.workspaceId,
  }).populate('userId', 'name');

  if (!member) {
    throw new ApiError(404, 'Workspace member not found');
  }

  if (member.userId._id.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot remove yourself from the workspace');
  }

  await member.deleteOne();

  await logActivity({
    workspaceId: req.params.workspaceId,
    actorId: req.user._id,
    action: 'removed_member',
    entityType: 'member',
    entityId: member.userId._id,
    summary: `${req.user.name} removed ${member.userId.name} from the workspace`,
  });

  res.json({
    success: true,
    message: 'Member removed from workspace',
  });
});

const regenerateInviteCode = asyncHandler(async (req, res) => {
  const workspace = await Workspace.findById(req.params.workspaceId);
  if (!workspace) {
    throw new ApiError(404, 'Workspace not found');
  }

  workspace.inviteCode = crypto.randomBytes(4).toString('hex').toUpperCase();
  await workspace.save();

  res.json({
    success: true,
    inviteCode: workspace.inviteCode,
  });
});

module.exports = {
  getMyWorkspaces,
  createWorkspace,
  joinWorkspace,
  getWorkspaceDetails,
  updateWorkspaceMemberRole,
  removeWorkspaceMember,
  regenerateInviteCode,
};
