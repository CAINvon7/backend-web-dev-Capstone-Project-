const jwt = require('jsonwebtoken');
const User = require('../models/User');
const WorkspaceMember = require('../models/WorkspaceMember');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  const token = authHeader.split(' ')[1];
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new ApiError(401, 'User belonging to this token no longer exists.');
  }

  req.user = user;
  next();
});

const requireWorkspaceMember = asyncHandler(async (req, res, next) => {
  const workspaceId =
    req.params.workspaceId || req.body.workspaceId || req.query.workspaceId;

  if (!workspaceId) {
    throw new ApiError(400, 'Workspace ID is required');
  }

  const membership = await WorkspaceMember.findOne({
    workspaceId,
    userId: req.user._id,
  });

  if (!membership) {
    throw new ApiError(403, 'You are not a member of this workspace');
  }

  req.workspaceMember = membership;
  next();
});

const requireWorkspaceRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.workspaceMember) {
      return next(new ApiError(403, 'Workspace membership required'));
    }
    if (!allowedRoles.includes(req.workspaceMember.role)) {
      return next(
        new ApiError(
          403,
          `Access denied. Required role: ${allowedRoles.join(' or ')}`
        )
      );
    }
    next();
  };
};

module.exports = {
  protect,
  requireWorkspaceMember,
  requireWorkspaceRole,
};
