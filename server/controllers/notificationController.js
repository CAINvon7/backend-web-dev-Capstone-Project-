const Notification = require('../models/Notification');
const Activity = require('../models/Activity');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Milestone = require('../models/Milestone');
const asyncHandler = require('../utils/asyncHandler');

const getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ userId: req.user._id })
    .populate('actorId', 'name avatarColor')
    .sort({ createdAt: -1 })
    .limit(40);

  const unreadCount = await Notification.countDocuments({
    userId: req.user._id,
    read: false,
  });

  res.json({
    success: true,
    notifications,
    unreadCount,
  });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  await Notification.findOneAndUpdate(
    { _id: req.params.notificationId, userId: req.user._id },
    { read: true }
  );

  res.json({
    success: true,
  });
});

const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { userId: req.user._id, read: false },
    { read: true }
  );

  res.json({
    success: true,
  });
});

const getActivities = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const { projectId } = req.query;

  const filter = { workspaceId };
  if (projectId) filter.projectId = projectId;

  const activities = await Activity.find(filter)
    .populate('actorId', 'name avatarColor')
    .populate('projectId', 'name color')
    .sort({ createdAt: -1 })
    .limit(50);

  res.json({
    success: true,
    activities,
  });
});

const getDashboardStats = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const now = new Date();

  const [projects, tasks, upcomingMilestones, recentActivities] = await Promise.all([
    Project.find({ workspaceId }).select('name status color endDate'),
    Task.find({ workspaceId })
      .populate('projectId', 'name color')
      .populate('assigneeIds', 'name avatarColor')
      .sort({ dueDate: 1 }),
    Milestone.find({ workspaceId, status: 'open', dueDate: { $gte: now } })
      .populate('projectId', 'name color')
      .sort({ dueDate: 1 })
      .limit(5),
    Activity.find({ workspaceId })
      .populate('actorId', 'name avatarColor')
      .sort({ createdAt: -1 })
      .limit(10),
  ]);

  const myTasks = tasks.filter((t) =>
    t.assigneeIds.some((u) => u._id.toString() === req.user._id.toString())
  );

  const overdueTasks = tasks.filter(
    (t) => t.dueDate && new Date(t.dueDate) < now && t.status !== 'done'
  );

  const completedTasks = tasks.filter((t) => t.status === 'done').length;

  res.json({
    success: true,
    stats: {
      totalProjects: projects.length,
      activeProjects: projects.filter((p) => p.status === 'active').length,
      totalTasks: tasks.length,
      completedTasks,
      overdueCount: overdueTasks.length,
      myTaskCount: myTasks.length,
    },
    myTasks: myTasks.slice(0, 8),
    overdueTasks: overdueTasks.slice(0, 8),
    upcomingMilestones,
    recentActivities,
  });
});

module.exports = {
  getNotifications,
  markNotificationRead,
  markAllRead,
  getActivities,
  getDashboardStats,
};
