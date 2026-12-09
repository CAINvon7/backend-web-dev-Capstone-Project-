import { useState } from 'react';
import { Copy, RefreshCw, Trash2, Shield } from 'lucide-react';
import api from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import ConfirmDialog from '../components/ConfirmDialog';

export default function TeamAdminPage() {
  const { activeWorkspace, members, fetchMembers } = useWorkspace();
  const { user } = useAuth();
  const { addToast } = useToast();
  const [removeTarget, setRemoveTarget] = useState(null);

  const isAdmin = activeWorkspace?.myRole === 'admin';

  const copyInvite = () => {
    if (!activeWorkspace?.inviteCode) return;
    navigator.clipboard.writeText(activeWorkspace.inviteCode);
    addToast('Invite code copied to clipboard');
  };

  const regenerateCode = async () => {
    try {
      await api.post(`/workspaces/${activeWorkspace._id}/invite-code`);
      await fetchMembers(activeWorkspace._id);
      addToast('Invite code regenerated');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const changeRole = async (memberId, role) => {
    try {
      await api.put(`/workspaces/${activeWorkspace._id}/members/${memberId}`, {
        role,
      });
      await fetchMembers(activeWorkspace._id);
      addToast('Member role updated');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleRemove = async () => {
    if (!removeTarget) return;
    try {
      await api.delete(
        `/workspaces/${activeWorkspace._id}/members/${removeTarget._id}`
      );
      await fetchMembers(activeWorkspace._id);
      addToast('Member removed from workspace');
      setRemoveTarget(null);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  if (!activeWorkspace) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Team & Workspace Admin</h1>
        <p className="text-sm text-slate-600">
          Manage workspace members, roles, and invitation codes.
        </p>
      </div>

      {/* Invite Code Card */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Workspace Invite Code</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Share this code with teammates so they can join {activeWorkspace.name}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <code className="px-4 py-2 rounded-xl bg-slate-100 text-slate-900 font-mono font-bold tracking-widest text-sm">
            {activeWorkspace.inviteCode}
          </code>
          <button
            onClick={copyInvite}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600"
            title="Copy invite code"
          >
            <Copy className="w-4 h-4" />
          </button>
          {isAdmin && (
            <button
              onClick={regenerateCode}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600"
              title="Regenerate invite code"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Member</th>
              <th className="px-5 py-3">Title</th>
              <th className="px-5 py-3">Role</th>
              {isAdmin && <th className="px-5 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((m) => (
              <tr key={m._id}>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar user={m.user} size="md" />
                    <div>
                      <p className="font-medium text-slate-900">{m.user.name}</p>
                      <p className="text-xs text-slate-500">{m.user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-slate-600">{m.user.title}</td>
                <td className="px-5 py-3.5">
                  {isAdmin && m.user._id !== user._id ? (
                    <select
                      value={m.role}
                      onChange={(e) => changeRole(m._id, e.target.value)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium bg-slate-50 capitalize"
                    >
                      <option value="admin">Admin</option>
                      <option value="manager">Manager</option>
                      <option value="member">Member</option>
                    </select>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 capitalize">
                      <Shield className="w-3 h-3" /> {m.role}
                    </span>
                  )}
                </td>
                {isAdmin && (
                  <td className="px-5 py-3.5 text-right">
                    {m.user._id !== user._id && (
                      <button
                        onClick={() => setRemoveTarget(m)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                        title="Remove member"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={!!removeTarget}
        title="Remove Member"
        message={`Remove ${removeTarget?.user?.name} from this workspace?`}
        confirmLabel="Remove"
        onConfirm={handleRemove}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
}
