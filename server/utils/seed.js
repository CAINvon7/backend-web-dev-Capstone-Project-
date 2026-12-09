require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const Workspace = require('../models/Workspace');
const WorkspaceMember = require('../models/WorkspaceMember');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Comment = require('../models/Comment');
const Milestone = require('../models/Milestone');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');

const seed = async () => {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Workspace.deleteMany({}),
    WorkspaceMember.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    Comment.deleteMany({}),
    Milestone.deleteMany({}),
    Activity.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('Demo@1234', 10);

  const [admin, manager, member] = await User.insertMany([
    {
      name: 'Aarav Sharma',
      email: 'admin@collabflow.demo',
      passwordHash,
      role: 'admin',
      title: 'Workspace Owner & Engineering Lead',
      bio: 'Oversees workspace strategy, architecture, and delivery.',
      avatarColor: '#4f46e5',
    },
    {
      name: 'Priya Nair',
      email: 'manager@collabflow.demo',
      passwordHash,
      role: 'manager',
      title: 'Project Manager',
      bio: 'Coordinates sprints, milestones, and cross-functional delivery.',
      avatarColor: '#0ea5e9',
    },
    {
      name: 'Rohan Verma',
      email: 'member@collabflow.demo',
      passwordHash,
      role: 'member',
      title: 'Full-Stack Developer',
      bio: 'Builds frontend components and REST APIs.',
      avatarColor: '#10b981',
    },
  ]);

  const workspace = await Workspace.create({
    name: 'CollabFlow Product Team',
    description: 'Main engineering and product delivery workspace.',
    ownerId: admin._id,
    inviteCode: 'DEMO2026',
  });

  await WorkspaceMember.insertMany([
    { workspaceId: workspace._id, userId: admin._id, role: 'admin' },
    { workspaceId: workspace._id, userId: manager._id, role: 'manager' },
    { workspaceId: workspace._id, userId: member._id, role: 'member' },
  ]);

  const now = new Date();
  const day = 24 * 60 * 60 * 1000;

  const [projectA, projectB] = await Project.insertMany([
    {
      workspaceId: workspace._id,
      name: 'Customer Portal v2.0',
      description: 'Redesigning the self-service customer portal with real-time analytics and improved onboarding.',
      ownerId: manager._id,
      members: [admin._id, manager._id, member._id],
      startDate: new Date(now.getTime() - 10 * day),
      endDate: new Date(now.getTime() + 20 * day),
      status: 'active',
      color: '#4f46e5',
    },
    {
      workspaceId: workspace._id,
      name: 'Mobile API Gateway',
      description: 'Unified REST & auth gateway for iOS and Android client apps.',
      ownerId: admin._id,
      members: [admin._id, member._id],
      startDate: new Date(now.getTime() - 5 * day),
      endDate: new Date(now.getTime() + 30 * day),
      status: 'active',
      color: '#0ea5e9',
    },
  ]);

  const tasks = await Task.insertMany([
    {
      workspaceId: workspace._id,
      projectId: projectA._id,
      title: 'Design responsive dashboard layout',
      description: 'Create sidebar navigation, KPI cards, and mobile drawer.',
      assigneeIds: [member._id],
      reporterId: manager._id,
      priority: 'high',
      status: 'done',
      dueDate: new Date(now.getTime() - 2 * day),
      labels: ['UI/UX', 'Frontend'],
    },
    {
      workspaceId: workspace._id,
      projectId: projectA._id,
      title: 'Implement JWT authentication & RBAC',
      description: 'Protect workspace and project routes with role-based middleware.',
      assigneeIds: [admin._id, member._id],
      reporterId: admin._id,
      priority: 'urgent',
      status: 'in_progress',
      dueDate: new Date(now.getTime() + 3 * day),
      labels: ['Backend', 'Security'],
    },
    {
      workspaceId: workspace._id,
      projectId: projectA._id,
      title: 'Add Kanban drag-and-status transitions',
      description: 'Allow team members to move tasks across To Do, In Progress, Review, and Done.',
      assigneeIds: [member._id],
      reporterId: manager._id,
      priority: 'medium',
      status: 'review',
      dueDate: new Date(now.getTime() + 5 * day),
      labels: ['Frontend'],
    },
    {
      workspaceId: workspace._id,
      projectId: projectA._id,
      title: 'Write API integration tests',
      description: 'Verify auth, project CRUD, and task permission checks.',
      assigneeIds: [manager._id],
      reporterId: admin._id,
      priority: 'low',
      status: 'todo',
      dueDate: new Date(now.getTime() + 9 * day),
      labels: ['Testing'],
    },
    {
      workspaceId: workspace._id,
      projectId: projectB._id,
      title: 'Configure rate limiting & CORS',
      description: 'Ensure gateway enforces strict origin and request limits.',
      assigneeIds: [member._id],
      reporterId: admin._id,
      priority: 'high',
      status: 'todo',
      dueDate: new Date(now.getTime() - 1 * day),
      labels: ['Security'],
    },
  ]);

  await Comment.create({
    taskId: tasks[1]._id,
    userId: manager._id,
    body: 'Please make sure non-admin members cannot delete projects on the backend.',
  });

  await Milestone.insertMany([
    {
      workspaceId: workspace._id,
      projectId: projectA._id,
      title: 'Beta Release Candidate',
      description: 'All core Kanban and auth workflows complete.',
      dueDate: new Date(now.getTime() + 7 * day),
      status: 'open',
    },
    {
      workspaceId: workspace._id,
      projectId: projectB._id,
      title: 'Gateway Security Audit',
      description: 'Complete penetration testing and CORS verification.',
      dueDate: new Date(now.getTime() + 14 * day),
      status: 'open',
    },
  ]);

  await Activity.insertMany([
    {
      workspaceId: workspace._id,
      projectId: projectA._id,
      actorId: admin._id,
      action: 'created_workspace',
      entityType: 'workspace',
      entityId: workspace._id,
      summary: `${admin.name} created workspace "${workspace.name}"`,
    },
    {
      workspaceId: workspace._id,
      projectId: projectA._id,
      actorId: manager._id,
      action: 'created_project',
      entityType: 'project',
      entityId: projectA._id,
      summary: `${manager.name} created project "${projectA.name}"`,
    },
  ]);

  await Notification.create({
    userId: member._id,
    workspaceId: workspace._id,
    actorId: manager._id,
    type: 'assignment',
    message: `${manager.name} assigned you to "Add Kanban drag-and-status transitions"`,
    link: `/projects/${projectA._id}`,
  });

  console.log('Seed completed successfully!');
  console.log('Demo accounts (password: Demo@1234):');
  console.log('  Admin:   admin@collabflow.demo');
  console.log('  Manager: manager@collabflow.demo');
  console.log('  Member:  member@collabflow.demo');
  console.log('  Workspace Invite Code: DEMO2026');
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
