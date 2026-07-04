import { useEffect, useState } from "react";
import { authFetch } from "../services/api";
import { useToast } from "../context/ToastContext";

function WaitlistSkeleton() {
  return (
    <div className="card p-4 flex items-center gap-4">
      <div className="skeleton w-8 h-8 rounded-full" />
      <div className="flex-1 space-y-2">
        <div className="skeleton h-4 w-40 rounded" />
        <div className="skeleton h-3 w-24 rounded" />
      </div>
      <div className="skeleton h-7 w-20 rounded-lg" />
    </div>
  );
}

function AdminWaitlist() {
  const { showToast } = useToast();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      setEntries(await authFetch("/waitlist") ?? []);
    } catch (err) {
      showToast(err.message || "Failed to load waitlist", "error");
    } finally {
      setLoading(false);
    }
  };

  const removeEntry = async (id) => {
    if (!window.confirm("Remove this person from the waitlist?")) return;
    try {
      await authFetch(`/waitlist/${id}`, { method: "DELETE" });
      showToast("Removed from waitlist", "success");
      load();
    } catch (err) {
      showToast(err.message || "Failed to remove entry", "error");
    }
  };

  const grouped = entries.reduce((acc, entry) => {
    const key = entry.room.roomNumber;
    if (!acc[key]) acc[key] = [];
    acc[key].push(entry);
    return acc;
  }, {});

  const roomNumbers = Object.keys(grouped).sort();

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Room Waitlist</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
          Everyone currently waiting for a busy or under-maintenance room
        </p>
      </div>

      {loading && (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <WaitlistSkeleton key={i} />)}
        </div>
      )}

      {!loading && entries.length === 0 && (
        <div className="card py-16 text-center">
          <p className="text-5xl mb-4">⏳</p>
          <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">No one is waiting</p>
          <p className="text-sm text-slate-400 dark:text-slate-500">
            When students or teachers join a room's waitlist, they'll show up here.
          </p>
        </div>
      )}

      {!loading && roomNumbers.length > 0 && (
        <div className="space-y-6">
          {roomNumbers.map((roomNumber) => (
            <div key={roomNumber}>
              <div className="flex items-center gap-2 mb-3">
                <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Room {roomNumber}
                </h2>
                <span className="text-xs bg-brand-50 dark:bg-brand-600/10 text-brand-600 dark:text-brand-400
                  border border-brand-200 dark:border-brand-500/30 px-2 py-0.5 rounded-full font-medium">
                  {grouped[roomNumber].length} waiting
                </span>
              </div>

              <div className="space-y-2">
                {grouped[roomNumber].map((entry, index) => (
                  <div key={entry.id} className="card p-4 flex items-center gap-4">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0
                      bg-brand-600 text-white">
                      #{index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {entry.user.name || entry.user.email}
                      </p>
                      <p className="text-xs text-slate-400 dark:text-slate-500">
                        Joined {new Date(entry.joinedAt).toLocaleString()}
                      </p>
                    </div>
                    <button
                      onClick={() => removeEntry(entry.id)}
                      className="text-xs font-medium text-red-500 dark:text-red-400
                        hover:text-red-700 dark:hover:text-red-300 hover:underline flex-shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminWaitlist;