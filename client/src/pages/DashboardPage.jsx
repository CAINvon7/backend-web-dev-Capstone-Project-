import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  Flag,
} from 'lucide-react';
import api from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';
import Avatar from '../components/Avatar';

export default function DashboardPage() {
  const { activeWorkspace } = useWorkspace();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      if (!activeWorkspace?._id) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await api.get(`/workspaces/${activeWorkspace._id}/dashboard`);
        setData(res.data);
      } catch {
        setData(null);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, [activeWorkspace?._id]);

  if (!activeWorkspace) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-lg mx-auto mt-10">
        <h2 className="text-xl font-bold text-slate-900">No Workspace Selected</h2>
        <p className="text-sm text-slate-600 mt-2">
          Create a new workspace or join one using an invite code to get started.
        </p>
        <Link
          to="/workspace-setup"
          className="inline-flex items-center gap-2 mt-5 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition"
        >
          Go to Workspace Setup <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-indigo-600" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const cards = [
    {
      label: 'Active Projects',
      value: stats.activeProjects ?? 0,
      sub: `${stats.totalProjects ?? 0} total`,
      icon: FolderKanban,
      color: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: 'Completed Tasks',
      value: stats.completedTasks ?? 0,
      sub: `of ${stats.totalTasks ?? 0} tasks`,
      icon: CheckCircle2,
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Assigned to Me',
      value: stats.myTaskCount ?? 0,
      sub: 'active & done',
      icon: Clock,
      color: 'text-sky-600 bg-sky-50',
    },
    {
      label: 'Overdue Tasks',
      value: stats.overdueCount ?? 0,
      sub: 'needs attention',
      icon: AlertCircle,
      color: 'text-rose-600 bg-rose-50',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {activeWorkspace.name}
          </h1>
          <p className="text-sm text-slate-600">
            Workspace overview, your tasks, and upcoming milestones.
          </p>
        </div>
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition self-start"
        >
          View Projects <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4"
            >
              <div className={`p-3 rounded-xl ${c.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">{c.label}</p>
                <p className="text-2xl font-bold text-slate-900">{c.value}</p>
                <p className="text-xs text-slate-400">{c.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* My Tasks */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Tasks Assigned to Me</h2>
            <Link to="/tasks" className="text-xs font-medium text-indigo-600 hover:underline">
              View all
            </Link>
          </div>
          {data?.myTasks?.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No tasks assigned to you yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data?.myTasks?.map((t) => (
                <Link
                  key={t._id}
                  to={`/projects/${t.projectId?._id}`}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 rounded-lg transition"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{t.title}</p>
                    <p className="text-xs text-slate-500">{t.projectId?.name}</p>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 capitalize shrink-0">
                    {t.status.replace('_', ' ')}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Milestones */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Upcoming Milestones</h2>
            <Link to="/calendar" className="text-xs font-medium text-indigo-600 hover:underline">
              Calendar
            </Link>
          </div>
          {data?.upcomingMilestones?.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No upcoming milestones.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data?.upcomingMilestones?.map((m) => (
                <div key={m._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Flag className="w-4 h-4 text-indigo-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{m.title}</p>
                      <p className="text-xs text-slate-500">{m.projectId?.name}</p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-600 shrink-0">
                    {new Date(m.dueDate).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
          <Link to="/activity" className="text-xs font-medium text-indigo-600 hover:underline">
            Full feed
          </Link>
        </div>
        {data?.recentActivities?.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">No recent activity.</p>
        ) : (
          <div className="space-y-3">
            {data?.recentActivities?.map((a) => (
              <div key={a._id} className="flex items-center gap-3 text-sm">
                <Avatar user={a.actorId} size="sm" />
                <p className="text-slate-700 flex-1">{a.summary}</p>
                <span className="text-xs text-slate-400 shrink-0">
                  {new Date(a.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
