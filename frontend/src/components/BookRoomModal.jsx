import { useState } from "react";
import { authFetch } from "../services/api";
import { useToast } from "../context/ToastContext";
import DateTimePicker from "./DateTimePicker";
import { toLocalDateTimeString } from "../utils/dateUtils";

function BookRoomModal({ room, onClose, onSuccess }) {
  const { showToast } = useToast();
  const [form, setForm] = useState({ startTime: "", endTime: "", purpose: "" });
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState(null); // ✅ NEW

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setSuggestion(null);
  };

  // ✅ NEW
  const fetchSuggestion = async () => {
    try {
      const durationMinutes = Math.round((new Date(form.endTime) - new Date(form.startTime)) / 60000);
      if (durationMinutes <= 0) return;
      const data = await authFetch(
        `/bookings/room/${room.id}/next-available?afterTime=${encodeURIComponent(form.startTime)}&durationMinutes=${durationMinutes}`
      );
      if (data?.nextAvailable) setSuggestion(data.nextAvailable);
    } catch {
      setSuggestion(null);
    }
  };

  // ✅ NEW
  const useSuggestedTime = () => {
    if (!suggestion) return;
    const durationMs = new Date(form.endTime) - new Date(form.startTime);
    const newStart = new Date(suggestion);
    const newEnd = new Date(newStart.getTime() + durationMs);
    setForm((f) => ({
      ...f,
      startTime: toLocalDateTimeString(newStart),
      endTime: toLocalDateTimeString(newEnd)
    }));
    setSuggestion(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.startTime || !form.endTime) { showToast("Please select start and end time", "error"); return; }
    const start = new Date(form.startTime);
    const end = new Date(form.endTime);
    const now = new Date();
    if (end <= start) { showToast("End time must be after start time", "error"); return; }
    if (start < now) { showToast("Cannot book in the past", "error"); return; }

    setLoading(true);
    setSuggestion(null);
    try {
      await authFetch(`/bookings/room/${room.id}`, {
        method: "POST",
        body: JSON.stringify({ startTime: form.startTime, endTime: form.endTime, purpose: form.purpose })
      });
      showToast("Booking submitted! Awaiting admin approval.", "info");
      onSuccess?.();
      onClose();
    } catch (err) {
      showToast(err.message || "Failed to submit booking", "error");
      if (err.status === 409) {
        fetchSuggestion();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-2xl p-6 w-full max-w-md animate-fade-in">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Book {room.roomNumber}</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Capacity: {room.capacity}</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl leading-none"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DateTimePicker
              label="Start Time"
              value={form.startTime}
              onChange={(val) => { setForm((f) => ({ ...f, startTime: val })); setSuggestion(null); }}
            />
            <DateTimePicker
              label="End Time"
              value={form.endTime}
              onChange={(val) => { setForm((f) => ({ ...f, endTime: val })); setSuggestion(null); }}
            />
          </div>

          <input
            type="text" name="purpose" placeholder="Purpose (optional)"
            value={form.purpose} onChange={onChange} className="input"
          />

          {/* ✅ NEW: conflict suggestion banner */}
          {suggestion && (
            <div className="flex items-center justify-between gap-3 p-3 rounded-lg border
              bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20">
              <p className="text-xs text-amber-700 dark:text-amber-300">
                💡 Taken. Next free: <strong>{new Date(suggestion).toLocaleString()}</strong>
              </p>
              <button
                type="button"
                onClick={useSuggestedTime}
                className="text-xs font-semibold text-amber-700 dark:text-amber-300 hover:underline flex-shrink-0"
              >
                Use this
              </button>
            </div>
          )}

          <p className="text-xs text-slate-400 dark:text-slate-500">
            Bookings require admin approval before they're confirmed.
          </p>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 disabled:opacity-50">
              {loading ? "Submitting..." : "Submit Booking"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default BookRoomModal;