import { useState, useEffect, useCallback } from 'react';
import { Flag, Plus, CheckCircle2, CalendarDays } from 'lucide-react';
import api from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';

export default function CalendarPage() {
  const { activeWorkspace } = useWorkspace();
  const { addToast } = useToast();
  const [milestones, setMilestones] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ projectId: '', title: '', description: '', dueDate: '' });

  const canManage = ['admin', 'manager'].includes(activeWorkspace?.myRole);

  const fetchData = useCallback(async () => {
    if (!activeWorkspace?._id) return;
    setLoading(true);
    try {
      const [mRes, pRes] = await Promise.all([
        api.get(`/workspaces/${activeWorkspace._id}/milestones`),
        api.get(`/workspaces/${activeWorkspace._id}/projects`),
      ]);
      setMilestones(mRes.data.milestones);
      setProjects(pRes.data.projects);
      if (pRes.data.projects[0]) {
        setForm((prev) => ({ ...prev, projectId: prev.projectId || pRes.data.projects[0]._id }));
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace?._id, addToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/workspaces/${activeWorkspace._id}/milestones`, form);
      addToast('Milestone created');
      setModalOpen(false);
      setForm({ projectId: projects[0]?._id || '', title: '', description: '', dueDate: '' });
      fetchData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const toggleStatus = async (m) => {
    if (!canManage) return;
    try {
      const next = m.status === 'open' ? 'completed' : 'open';
      await api.put(`/workspaces/${activeWorkspace._id}/milestones/${m._id}`, {
        status: next,
      });
      addToast(`Milestone marked ${next}`);
      fetchData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Milestones & Calendar</h1>
          <p className="text-sm text-slate-600">Track key project deadlines and release goals.</p>
        </div>
        {canManage && projects.length > 0 && (
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Add Milestone
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-indigo-600" />
        </div>
      ) : milestones.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <CalendarDays className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-500">No milestones scheduled yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {milestones.map((m) => (
            <div
              key={m._id}
              className="bg-white p-5 rounded-2xl border border-slate-200 flex items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`p-2.5 rounded-xl ${
                    m.status === 'completed'
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'bg-indigo-50 text-indigo-600'
                  }`}
                >
                  {m.status === 'completed' ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Flag className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">{m.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{m.projectId?.name}</p>
                  {m.description && (
                    <p className="text-sm text-slate-600 mt-1.5">{m.description}</p>
                  )}
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-medium text-slate-900">
                  {new Date(m.dueDate).toLocaleDateString()}
                </p>
                {canManage && (
                  <button
                    onClick={() => toggleStatus(m)}
                    className="mt-1.5 text-xs font-medium text-indigo-600 hover:underline capitalize"
                  >
                    {m.status === 'open' ? 'Mark Completed' : 'Reopen'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Add Milestone</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Project</label>
                <select
                  value={form.projectId}
                  onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  {projects.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Due Date</label>
                <input
                  type="date"
                  required
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm bg-slate-100 text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white"
                >
                  Save Milestone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
