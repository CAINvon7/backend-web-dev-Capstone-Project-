const express = require('express');
const {
  protect,
  requireWorkspaceMember,
  requireWorkspaceRole,
} = require('../middleware/auth');
const {
  getMyWorkspaces,
  createWorkspace,
  joinWorkspace,
  getWorkspaceDetails,
  updateWorkspaceMemberRole,
  removeWorkspaceMember,
  regenerateInviteCode,
} = require('../controllers/workspaceController');
const {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');
const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  addComment,
  deleteComment,
} = require('../controllers/taskController');
const {
  getMilestones,
  createMilestone,
  updateMilestone,
  deleteMilestone,
} = require('../controllers/milestoneController');
const {
  getActivities,
  getDashboardStats,
} = require('../controllers/notificationController');

const router = express.Router();

router.use(protect);

// Workspace list / create / join
router.get('/', getMyWorkspaces);
router.post('/', createWorkspace);
router.post('/join', joinWorkspace);

// Workspace-scoped routes
router.get('/:workspaceId', requireWorkspaceMember, getWorkspaceDetails);
router.post(
  '/:workspaceId/invite-code',
  requireWorkspaceMember,
  requireWorkspaceRole('admin'),
  regenerateInviteCode
);
router.put(
  '/:workspaceId/members/:memberId',
  requireWorkspaceMember,
  requireWorkspaceRole('admin'),
  updateWorkspaceMemberRole
);
router.delete(
  '/:workspaceId/members/:memberId',
  requireWorkspaceMember,
  requireWorkspaceRole('admin'),
  removeWorkspaceMember
);

// Dashboard & Activity
router.get('/:workspaceId/dashboard', requireWorkspaceMember, getDashboardStats);
router.get('/:workspaceId/activities', requireWorkspaceMember, getActivities);

// Projects
router.get('/:workspaceId/projects', requireWorkspaceMember, getProjects);
router.get('/:workspaceId/projects/:projectId', requireWorkspaceMember, getProjectById);
router.post(
  '/:workspaceId/projects',
  requireWorkspaceMember,
  requireWorkspaceRole('admin', 'manager'),
  createProject
);
router.put(
  '/:workspaceId/projects/:projectId',
  requireWorkspaceMember,
  requireWorkspaceRole('admin', 'manager'),
  updateProject
);
router.delete(
  '/:workspaceId/projects/:projectId',
  requireWorkspaceMember,
  requireWorkspaceRole('admin'),
  deleteProject
);

// Tasks & Comments
router.get('/:workspaceId/tasks', requireWorkspaceMember, getTasks);
router.get('/:workspaceId/tasks/:taskId', requireWorkspaceMember, getTaskById);
router.post('/:workspaceId/tasks', requireWorkspaceMember, createTask);
router.put('/:workspaceId/tasks/:taskId', requireWorkspaceMember, updateTask);
router.delete('/:workspaceId/tasks/:taskId', requireWorkspaceMember, deleteTask);
router.post('/:workspaceId/tasks/:taskId/comments', requireWorkspaceMember, addComment);
router.delete(
  '/:workspaceId/tasks/:taskId/comments/:commentId',
  requireWorkspaceMember,
  deleteComment
);

// Milestones
router.get('/:workspaceId/milestones', requireWorkspaceMember, getMilestones);
router.post(
  '/:workspaceId/milestones',
  requireWorkspaceMember,
  requireWorkspaceRole('admin', 'manager'),
  createMilestone
);
router.put(
  '/:workspaceId/milestones/:milestoneId',
  requireWorkspaceMember,
  requireWorkspaceRole('admin', 'manager'),
  updateMilestone
);
router.delete(
  '/:workspaceId/milestones/:milestoneId',
  requireWorkspaceMember,
  requireWorkspaceRole('admin', 'manager'),
  deleteMilestone
);

module.exports = router;
