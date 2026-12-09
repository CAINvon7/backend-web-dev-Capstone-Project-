import { useState, useEffect } from 'react';
import { Activity as ActivityIcon } from 'lucide-react';
import api from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';
import Avatar from '../components/Avatar';

export default function ActivityPage() {
  const { activeWorkspace } = useWorkspace();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchActivities = async () => {
      if (!activeWorkspace?._id) return;
      setLoading(true);
      try {
        const { data } = await api.get(
          `/workspaces/${activeWorkspace._id}/activities`
        );
        setActivities(data.activities);
      } catch {
        setActivities([]);
      } finally {
        setLoading(false);
      }
    };
    fetchActivities();
  }, [activeWorkspace?._id]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Activity Feed</h1>
        <p className="text-sm text-slate-600">
          Audit trail of workspace, project, task, and comment updates.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-indigo-600" />
        </div>
      ) : activities.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <ActivityIcon className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-500">No activity recorded yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {activities.map((a) => (
            <div key={a._id} className="p-4 flex items-center gap-3.5">
              <Avatar user={a.actorId} size="md" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-800">{a.summary}</p>
                {a.projectId && (
                  <p className="text-xs text-slate-500 mt-0.5">{a.projectId.name}</p>
                )}
              </div>
              <span className="text-xs text-slate-400 shrink-0">
                {new Date(a.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
