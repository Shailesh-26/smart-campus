import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { authFetch } from "../services/api";

const TYPE_ICONS = {
  BOOKING_APPROVED: "✅",
  BOOKING_REJECTED: "❌",
  BOOKING_REMINDER: "⏰",
  WAITLIST_JOINED: "📋",
  ROOM_AVAILABLE: "🟢",
  GENERAL: "🔔",
  NEW_BOOKING_REQUEST: "📨",
};

function timeAgo(dateString) {
  const seconds = Math.floor((new Date() - new Date(dateString)) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const pollRef = useRef(null);

  const loadUnreadCount = async () => {
    try {
      const data = await authFetch("/notifications/unread-count");
      setUnreadCount(data?.count ?? 0);
    } catch {
      // silent — badge just won't update this cycle
    }
  };

  const loadNotifications = async () => {
    setLoading(true);
    try {
      setNotifications(await authFetch("/notifications/my") ?? []);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUnreadCount();
    pollRef.current = setInterval(loadUnreadCount, 30000);
    return () => clearInterval(pollRef.current);
  }, []);

  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    if (next) loadNotifications();
  };

  const handleClick = async (notification) => {
    if (!notification.read) {
      try {
        await authFetch(`/notifications/${notification.id}/read`, { method: "PUT" });
        setUnreadCount((c) => Math.max(0, c - 1));
        setNotifications((prev) =>
          prev.map((n) => (n.id === notification.id ? { ...n, read: true } : n))
        );
      } catch {
        // not critical if this fails — worst case it stays unread
      }
    }
    setOpen(false);
    if (notification.link) navigate(notification.link);
  };

  const markAllRead = async () => {
    try {
      await authFetch("/notifications/read-all", { method: "PUT" });
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // fine to leave as-is on failure
    }
  };

  return (
    <div className="relative">
      <button
        onClick={toggleOpen}
        className="relative p-2 rounded-lg transition
          text-slate-500 dark:text-slate-400
          hover:text-slate-700 dark:hover:text-white
          hover:bg-slate-100 dark:hover:bg-slate-800"
      >
        <span className="text-lg">🔔</span>
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute top-full right-0 mt-2 w-80 z-50 rounded-xl shadow-2xl overflow-hidden
            bg-white dark:bg-slate-900
            border border-slate-100 dark:border-slate-800
            animate-fade-in">

            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Notifications</p>
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
                >
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-96 overflow-y-auto">
              {loading ? (
                <div className="p-4 space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex gap-3">
                      <div className="skeleton w-8 h-8 rounded-full flex-shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <div className="skeleton h-3 w-full rounded" />
                        <div className="skeleton h-3 w-20 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : notifications.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-3xl mb-2">🔕</p>
                  <p className="text-sm text-slate-400 dark:text-slate-500">No notifications yet</p>
                </div>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => handleClick(n)}
                    className={`w-full flex items-start gap-3 px-4 py-3 text-left transition border-b last:border-0
                      border-slate-50 dark:border-slate-800/50
                      hover:bg-slate-50 dark:hover:bg-slate-800
                      ${!n.read ? "bg-brand-50/50 dark:bg-brand-600/[0.04]" : ""}`}
                  >
                    <span className="text-lg flex-shrink-0">{TYPE_ICONS[n.type] || "🔔"}</span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm leading-snug ${!n.read
                        ? "font-medium text-slate-900 dark:text-white"
                        : "text-slate-600 dark:text-slate-400"
                        }`}>
                        {n.message}
                      </p>
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                        {timeAgo(n.createdAt)}
                      </p>
                    </div>
                    {!n.read && (
                      <span className="w-2 h-2 rounded-full bg-brand-600 flex-shrink-0 mt-1.5" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default NotificationBell;