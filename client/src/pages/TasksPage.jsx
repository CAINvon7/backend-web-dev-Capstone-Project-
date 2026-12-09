import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, CheckSquare } from 'lucide-react';
import api from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';

export default function TasksPage() {
  const { activeWorkspace, members } = useWorkspace();
  const { addToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [assigneeId, setAssigneeId] = useState('all');

  const fetchTasks = useCallback(async () => {
    if (!activeWorkspace?._id) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/workspaces/${activeWorkspace._id}/tasks`, {
        params: { search, status, priority, assigneeId },
      });
      setTasks(data.tasks);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace?._id, search, status, priority, assigneeId, addToast]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">All Tasks</h1>
        <p className="text-sm text-slate-600">
          Filter and track tasks across all projects in this workspace.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
        >
          <option value="all">All Statuses</option>
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="review">Review</option>
          <option value="done">Done</option>
        </select>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
        >
          <option value="all">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
        <select
          value={assigneeId}
          onChange={(e) => setAssigneeId(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
        >
          <option value="all">All Assignees</option>
          {members.map((m) => (
            <option key={m.user._id} value={m.user._id}>
              {m.user.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-indigo-600" />
        </div>
      ) : tasks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <CheckSquare className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-500">No tasks match your filters.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Task</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Assignees</th>
                <th className="px-4 py-3">Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((t) => (
                <tr key={t._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    <Link
                      to={`/projects/${t.projectId?._id}`}
                      className="hover:text-indigo-600"
                    >
                      {t.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{t.projectId?.name}</td>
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
    </div>
  );
}
