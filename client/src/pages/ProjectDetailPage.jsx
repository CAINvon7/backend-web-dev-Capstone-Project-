import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Plus,
  LayoutGrid,
  List,
  ArrowLeft,
  MessageSquare,
  Paperclip,
  Calendar,
  Trash2,
  Send,
  X,
} from 'lucide-react';
import api from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import ConfirmDialog from '../components/ConfirmDialog';

const COLUMNS = [
  { id: 'todo', label: 'To Do', color: 'bg-slate-100 text-slate-700' },
  { id: 'in_progress', label: 'In Progress', color: 'bg-sky-100 text-sky-700' },
  { id: 'review', label: 'Review', color: 'bg-amber-100 text-amber-700' },
  { id: 'done', label: 'Done', color: 'bg-emerald-100 text-emerald-700' },
];

const PRIORITY_BADGE = {
  low: 'bg-slate-100 text-slate-600',
  medium: 'bg-sky-50 text-sky-700',
  high: 'bg-amber-50 text-amber-700',
  urgent: 'bg-rose-50 text-rose-700',
};

export default function ProjectDetailPage() {
  const { projectId } = useParams();
  const { activeWorkspace, members } = useWorkspace();
  const { addToast } = useToast();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('kanban');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');

  // Create Task Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    priority: 'medium',
    status: 'todo',
    dueDate: '',
    assigneeIds: [],
  });

  // Task Detail Modal
  const [selectedTask, setSelectedTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [attachmentLabel, setAttachmentLabel] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchProjectAndTasks = useCallback(async () => {
    if (!activeWorkspace?._id || !projectId) return;
    setLoading(true);
    try {
      const [projRes, tasksRes] = await Promise.all([
        api.get(`/workspaces/${activeWorkspace._id}/projects/${projectId}`),
        api.get(`/workspaces/${activeWorkspace._id}/tasks`, {
          params: {
            projectId,
            priority: priorityFilter,
            assigneeId: assigneeFilter,
          },
        }),
      ]);
      setProject(projRes.data.project);
      setTasks(tasksRes.data.tasks);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace?._id, projectId, priorityFilter, assigneeFilter, addToast]);

  useEffect(() => {
    fetchProjectAndTasks();
  }, [fetchProjectAndTasks]);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/workspaces/${activeWorkspace._id}/tasks`, {
        ...newTask,
        projectId,
      });
      addToast('Task created');
      setCreateOpen(false);
      setNewTask({
        title: '',
        description: '',
        priority: 'medium',
        status: 'todo',
        dueDate: '',
        assigneeIds: [],
      });
      fetchProjectAndTasks();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await api.put(`/workspaces/${activeWorkspace._id}/tasks/${taskId}`, {
        status: newStatus,
      });
      setTasks((prev) =>
        prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t))
      );
      if (selectedTask?._id === taskId) {
        setSelectedTask((prev) => ({ ...prev, status: newStatus }));
      }
      addToast('Task status updated');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const openTaskDetail = async (task) => {
    try {
      const { data } = await api.get(
        `/workspaces/${activeWorkspace._id}/tasks/${task._id}`
      );
      setSelectedTask(data.task);
      setComments(data.comments);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      const { data } = await api.post(
        `/workspaces/${activeWorkspace._id}/tasks/${selectedTask._id}/comments`,
        { body: commentText }
      );
      setComments((prev) => [...prev, data.comment]);
      setCommentText('');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleAddAttachment = async (e) => {
    e.preventDefault();
    if (!attachmentLabel.trim() || !attachmentUrl.trim()) return;
    try {
      const updated = [
        ...(selectedTask.attachments || []),
        { label: attachmentLabel.trim(), url: attachmentUrl.trim() },
      ];
      const { data } = await api.put(
        `/workspaces/${activeWorkspace._id}/tasks/${selectedTask._id}`,
        { attachments: updated }
      );
      setSelectedTask(data.task);
      setAttachmentLabel('');
      setAttachmentUrl('');
      addToast('Attachment link added');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(
        `/workspaces/${activeWorkspace._id}/tasks/${deleteTarget._id}`
      );
      addToast('Task deleted');
      setDeleteTarget(null);
      setSelectedTask(null);
      fetchProjectAndTasks();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const toggleNewTaskAssignee = (userId) => {
    setNewTask((prev) => ({
      ...prev,
      assigneeIds: prev.assigneeIds.includes(userId)
        ? prev.assigneeIds.filter((id) => id !== userId)
        : [...prev.assigneeIds, userId],
    }));
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center py-16">
        <p className="text-slate-600">Project not found.</p>
        <Link to="/projects" className="text-indigo-600 text-sm font-medium mt-2 inline-block">
          Back to Projects
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Projects
          </Link>
          <div className="flex items-center gap-3">
            <span
              className="w-3.5 h-3.5 rounded-full"
              style={{ backgroundColor: project.color || '#4f46e5' }}
            />
            <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
          </div>
          <p className="text-sm text-slate-600 mt-1">{project.description}</p>
        </div>

        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition self-start"
        >
          <Plus className="w-4 h-4" /> Add Task
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium bg-slate-50"
          >
            <option value="all">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium bg-slate-50"
          >
            <option value="all">All Assignees</option>
            {members.map((m) => (
              <option key={m.user._id} value={m.user._id}>
                {m.user.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => setView('kanban')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
              view === 'kanban' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" /> Kanban
          </button>
          <button
            onClick={() => setView('list')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
              view === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <List className="w-3.5 h-3.5" /> List
          </button>
        </div>
      </div>

      {/* Kanban View */}
      {view === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {COLUMNS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.id);
            return (
              <div
                key={col.id}
                className="bg-slate-100/80 rounded-2xl p-3.5 flex flex-col gap-3 min-h-[320px]"
              >
                <div className="flex items-center justify-between px-1">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${col.color}`}>
                    {col.label}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {colTasks.length}
                  </span>
                </div>

                {colTasks.map((t) => (
                  <div
                    key={t._id}
                    className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs hover:shadow-md transition cursor-pointer"
                    onClick={() => openTaskDetail(t)}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full capitalize ${
                          PRIORITY_BADGE[t.priority]
                        }`}
                      >
                        {t.priority}
                      </span>
                      <select
                        value={t.status}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleStatusChange(t._id, e.target.value)}
                        className="text-[11px] border border-slate-200 rounded-md px-1.5 py-0.5 bg-slate-50 text-slate-700"
                      >
                        {COLUMNS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900">{t.title}</h4>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex -space-x-1.5">
                        {(t.assigneeIds || []).map((u) => (
                          <Avatar key={u._id} user={u} size="sm" />
                        ))}
                      </div>
                      {t.dueDate && (
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(t.dueDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Task</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Assignees</th>
                <th className="px-4 py-3">Due Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((t) => (
                <tr
                  key={t._id}
                  onClick={() => openTaskDetail(t)}
                  className="hover:bg-slate-50 cursor-pointer"
                >
                  <td className="px-4 py-3 font-medium text-slate-900">{t.title}</td>
                  <td className="px-4 py-3 capitalize">{t.status.replace('_', ' ')}</td>
                  <td className="px-4 py-3 capitalize">{t.priority}</td>
                  <td className="px-4 py-3">
                    <div className="flex -space-x-1.5">
                      {(t.assigneeIds || []).map((u) => (
                        <Avatar key={u._id} user={u} size="sm" />
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Task Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Create New Task</h2>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={newTask.description}
                  onChange={(e) =>
                    setNewTask({ ...newTask, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={newTask.status}
                    onChange={(e) => setNewTask({ ...newTask, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    {COLUMNS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={newTask.dueDate}
                    onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Assignees
                </label>
                <div className="flex flex-wrap gap-2">
                  {members.map((m) => {
                    const selected = newTask.assigneeIds.includes(m.user._id);
                    return (
                      <button
                        key={m.user._id}
                        type="button"
                        onClick={() => toggleNewTaskAssignee(m.user._id)}
                        className={`px-3 py-1 rounded-full text-xs font-medium border ${
                          selected
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {m.user.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium bg-slate-100 text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task Detail Modal */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{selectedTask.title}</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Reported by {selectedTask.reporterId?.name}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setDeleteTarget(selectedTask)}
                  className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                  title="Delete task"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSelectedTask(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <p className="text-sm text-slate-700 whitespace-pre-line">
              {selectedTask.description || 'No description provided.'}
            </p>

            {/* Attachments */}
            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
                <Paperclip className="w-4 h-4 text-slate-500" /> Attachments & Links
              </h3>
              <div className="space-y-1.5 mb-3">
                {(selectedTask.attachments || []).map((att, idx) => (
                  <a
                    key={idx}
                    href={att.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-xs text-indigo-600 hover:underline"
                  >
                    {att.label} — {att.url}
                  </a>
                ))}
              </div>
              <form onSubmit={handleAddAttachment} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Label (e.g., Figma)"
                  value={attachmentLabel}
                  onChange={(e) => setAttachmentLabel(e.target.value)}
                  className="w-1/3 px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
                <input
                  type="url"
                  placeholder="https://..."
                  value={attachmentUrl}
                  onChange={(e) => setAttachmentUrl(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-medium"
                >
                  Add
                </button>
              </form>
            </div>

            {/* Comments */}
            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5 mb-3">
                <MessageSquare className="w-4 h-4 text-slate-500" /> Comments ({comments.length})
              </h3>
              <div className="space-y-3 max-h-48 overflow-y-auto mb-3">
                {comments.map((c) => (
                  <div key={c._id} className="flex gap-2.5 bg-slate-50 p-3 rounded-xl">
                    <Avatar user={c.userId} size="sm" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900">
                          {c.userId?.name}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(c.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 mt-1">{c.body}</p>
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddComment} className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" /> Post
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Task"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        onConfirm={handleDeleteTask}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
