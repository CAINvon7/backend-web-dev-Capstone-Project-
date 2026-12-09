import { useState, useEffect } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      addToast('All notifications marked as read');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const markOneRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-600">
            Alerts for task assignments, comments, and status updates.
          </p>
        </div>
        <button
          onClick={markAllRead}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <CheckCheck className="w-4 h-4" /> Mark all read
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-indigo-600" />
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Bell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-500">You are all caught up!</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {notifications.map((n) => (
            <div
              key={n._id}
              onClick={() => !n.read && markOneRead(n._id)}
              className={`p-4 flex items-center justify-between gap-4 cursor-pointer transition ${
                n.read ? 'bg-white' : 'bg-indigo-50/50'
              }`}
            >
              <div>
                <p className="text-sm font-medium text-slate-900">{n.message}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
              {!n.read && (
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 shrink-0" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
