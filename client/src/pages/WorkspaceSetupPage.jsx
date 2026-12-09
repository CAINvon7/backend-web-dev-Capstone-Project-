import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, KeyRound } from 'lucide-react';
import api from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';

export default function WorkspaceSetupPage() {
  const [wsName, setWsName] = useState('');
  const [wsDesc, setWsDesc] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const { fetchWorkspaces, selectWorkspace } = useWorkspace();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/workspaces', {
        name: wsName,
        description: wsDesc,
      });
      await fetchWorkspaces();
      selectWorkspace(data.workspace);
      addToast(`Workspace "${data.workspace.name}" created!`);
      navigate('/dashboard');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/workspaces/join', { inviteCode });
      await fetchWorkspaces();
      selectWorkspace(data.workspace);
      addToast(`Joined "${data.workspace.name}"!`);
      navigate('/dashboard');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Workspace Setup</h1>
        <p className="text-sm text-slate-600 mt-1">
          Create a new team workspace or join an existing one with an invite code.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
              <PlusCircle className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">Create Workspace</h2>
          </div>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Workspace Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={wsName}
                onChange={(e) => setWsName(e.target.value)}
                placeholder="e.g., Acme Engineering"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Description (optional)
              </label>
              <textarea
                rows={3}
                value={wsDesc}
                onChange={(e) => setWsDesc(e.target.value)}
                placeholder="What does this team work on?"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition disabled:opacity-50"
            >
              Create Workspace
            </button>
          </form>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <KeyRound className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">Join with Invite Code</h2>
          </div>
          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Invite Code
              </label>
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="e.g., DEMO2026"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <p className="text-xs text-slate-500 mt-1.5">
                Tip: Use <code className="bg-slate-100 px-1.5 py-0.5 rounded">DEMO2026</code> to join the seeded demo workspace.
              </p>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition disabled:opacity-50"
            >
              Join Workspace
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
