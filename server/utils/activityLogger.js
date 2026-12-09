const Activity = require('../models/Activity');
const Notification = require('../models/Notification');

const logActivity = async ({
  workspaceId,
  projectId = null,
  actorId,
  action,
  entityType,
  entityId = null,
  summary,
}) => {
  try {
    await Activity.create({
      workspaceId,
      projectId,
      actorId,
      action,
      entityType,
      entityId,
      summary,
    });
  } catch (err) {
    console.error('Failed to log activity:', err.message);
  }
};

const notifyUsers = async ({
  userIds = [],
  workspaceId,
  actorId,
  type = 'assignment',
  message,
  link = '/dashboard',
}) => {
  try {
    const uniqueRecipients = [
      ...new Set(userIds.map((id) => id.toString())),
    ].filter((id) => id !== actorId.toString());

    if (uniqueRecipients.length === 0) return;

    await Notification.insertMany(
      uniqueRecipients.map((userId) => ({
        userId,
        workspaceId,
        actorId,
        type,
        message,
        link,
      }))
    );
  } catch (err) {
    console.error('Failed to create notifications:', err.message);
  }
};

module.exports = { logActivity, notifyUsers };
