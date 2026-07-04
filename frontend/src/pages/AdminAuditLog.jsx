import { useEffect, useState } from "react";
import { authFetch } from "../services/api";
import { useToast } from "../context/ToastContext";

const ACTION_STYLES = {
  BOOKING_APPROVED: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30",
  BOOKING_REJECTED: "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-200 dark:border-red-500/30",
  BOOKING_CANCELLED_BY_ADMIN: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
  ROLE_CHANGED: "bg-brand-50 dark:bg-brand-600/10 text-brand-700 dark:text-brand-400 border-brand-200 dark:border-brand-500/30",
  ROOM_CREATED: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30",
  ROOM_UPDATED: "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30",
  ROOM_DELETED: "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-200 dark:border-red-500/30",
  ROOM_MAINTENANCE_ON: "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30",
  ROOM_MAINTENANCE_OFF: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30",
};

function ActionBadge({ action }) {
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${ACTION_STYLES[action] || "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"}`}>
      {action.replaceAll("_", " ")}
    </span>
  );
}

function LogSkeleton() {
  return (
    <div className="card p-4 space-y-2">
      <div className="flex items-center gap-2">
        <div className="skeleton h-4 w-32 rounded" />
        <div className="skeleton h-4 w-24 rounded" />
      </div>
      <div className="skeleton h-3 w-72 rounded" />
    </div>
  );
}

function AdminAuditLog() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, [page]);

  const load = async () => {
    setLoading(true);
    try {
      const data = await authFetch(`/audit-logs?page=${page}&size=20`);
      setLogs(data?.content ?? []);
      setTotalPages(data?.totalPages ?? 0);
    } catch (err) {
      showToast(err.message || "Failed to load audit log", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Audit Log</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
          A record of admin actions across the system
        </p>
      </div>

      {loading && (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <LogSkeleton key={i} />)}
        </div>
      )}

      {!loading && logs.length === 0 && (
        <div className="card py-16 text-center">
          <p className="text-5xl mb-4">📜</p>
          <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">No activity yet</p>
          <p className="text-sm text-slate-400 dark:text-slate-500">
            Admin actions like approvals, role changes, and room edits will show up here.
          </p>
        </div>
      )}

      {!loading && logs.length > 0 && (
        <div className="space-y-3">
          {logs.map((log) => (
            <div key={log.id} className="card p-4 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <ActionBadge action={log.action} />
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300">{log.description}</p>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                by {log.actor.name || log.actor.email}
              </p>
            </div>
          ))}
        </div>
      )}

      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            ‹ Previous
          </button>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Page {page + 1} of {totalPages}
          </p>
          <button
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page === totalPages - 1}
            className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next ›
          </button>
        </div>
      )}
    </div>
  );
}

export default AdminAuditLog;