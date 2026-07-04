import { useState, useRef, useEffect } from "react";
import WheelColumn from "./WheelColumn";

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAY_NAMES = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function pad(n) { return String(n).padStart(2, "0"); }

function formatDateTimeLabel(value) {
  if (!value) return "Select date & time";
  const d = new Date(value);
  if (isNaN(d)) return "Select date & time";
  return d.toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function parseValue(value) {
  if (!value) return { date: null, hour: null, minute: null };
  const [datePart, timePart] = value.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  let hour = null, minute = null;
  if (timePart) {
    const [h, min] = timePart.split(":").map(Number);
    hour = h; minute = min;
  }
  return { date, hour, minute };
}

function buildValue(date, hour, minute) {
  if (!date) return "";
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  if (hour === null || minute === null) return `${y}-${m}-${d}`;
  return `${y}-${m}-${d}T${pad(hour)}:${pad(minute)}`;
}

function isSameDay(a, b) {
  return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function startOfDay(d) {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function DateTimePicker({ value, onChange, label }) {
  const [open, setOpen] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const wrapperRef = useRef(null);

  const { date: selectedDate, hour: selectedHour, minute: selectedMinute } = parseValue(value);
  const [viewMonth, setViewMonth] = useState(
    selectedDate
      ? new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
      : new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const today = startOfDay(new Date());

  const selectDate = (d) => {
    onChange(buildValue(d, selectedHour ?? 9, selectedMinute ?? 0));
  };
  const selectHour = (h) => onChange(buildValue(selectedDate ?? today, h, selectedMinute ?? 0));
  const selectMinute = (m) => onChange(buildValue(selectedDate ?? today, selectedHour ?? 9, m));

  const quickPick = (daysFromToday) => {
    const d = new Date(today);
    d.setDate(d.getDate() + daysFromToday);
    setViewMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    selectDate(d);
  };

  const handleManualTimeChange = (e) => {
    const [h, m] = e.target.value.split(":").map(Number);
    onChange(buildValue(selectedDate ?? today, h, m));
  };

  const firstOfMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
  const startWeekday = firstOfMonth.getDay();
  const daysInMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(new Date(viewMonth.getFullYear(), viewMonth.getMonth(), day));

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const minutes = [0, 15, 30, 45];

  return (
    <div className="relative" ref={wrapperRef}>
      {label && (
        <label className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 block">{label}</label>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="input w-full text-left flex items-center justify-between"
      >
        <span className={value ? "text-slate-900 dark:text-white" : "text-slate-400 dark:text-slate-500"}>
          {formatDateTimeLabel(value)}
        </span>
        <span className="text-slate-400">📅</span>
      </button>

      {open && (
        <div className="absolute z-50 mt-2 w-[90vw] sm:w-[460px] rounded-xl shadow-2xl overflow-hidden
          bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 animate-fade-in">

          {/* QUICK CHIPS — full-width top bar */}
          <div className="flex gap-2 p-3 border-b border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => quickPick(0)}
              className="flex-1 text-xs font-semibold py-1.5 rounded-lg border transition
                border-brand-200 dark:border-brand-500/30 text-brand-600 dark:text-brand-400
                hover:bg-brand-50 dark:hover:bg-brand-600/10">
              Today
            </button>
            <button type="button" onClick={() => quickPick(1)}
              className="flex-1 text-xs font-semibold py-1.5 rounded-lg border transition
                border-brand-200 dark:border-brand-500/30 text-brand-600 dark:text-brand-400
                hover:bg-brand-50 dark:hover:bg-brand-600/10">
              Tomorrow
            </button>
          </div>

          {/* ✅ CHANGED: calendar + time now side-by-side (stacked on small screens) */}
          <div className="flex flex-col sm:flex-row">

            {/* CALENDAR */}
            <div className="flex-1 p-4 sm:border-r border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <button type="button"
                  onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 px-2">‹</button>
                <p className="text-sm font-semibold text-slate-800 dark:text-white">
                  {MONTH_NAMES[viewMonth.getMonth()]} {viewMonth.getFullYear()}
                </p>
                <button type="button"
                  onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 px-2">›</button>
              </div>

              <div className="grid grid-cols-7 mb-1">
                {DAY_NAMES.map((d) => (
                  <div key={d} className="text-center text-xs font-medium text-slate-400 dark:text-slate-500 py-1">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {cells.map((cellDate, i) => {
                  if (!cellDate) return <div key={i} />;
                  const isPast = startOfDay(cellDate) < today;
                  const isToday = isSameDay(cellDate, today);
                  const isSelected = isSameDay(cellDate, selectedDate);
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={isPast}
                      onClick={() => selectDate(cellDate)}
                      className={`h-8 w-8 rounded-lg text-sm flex items-center justify-center transition mx-auto
                        ${isPast ? "text-slate-300 dark:text-slate-700 cursor-not-allowed" :
                          isSelected ? "bg-brand-600 text-white font-bold" :
                          isToday ? "border border-brand-400 text-brand-600 dark:text-brand-400 font-semibold" :
                          "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"}`}
                    >
                      {cellDate.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* TIME — beside the calendar now, not gated behind date selection */}
            <div className="sm:w-44 p-4 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Time</p>
                <button
                  type="button"
                  onClick={() => setManualMode((m) => !m)}
                  className="text-xs text-brand-600 dark:text-brand-400 hover:underline font-medium"
                >
                  {manualMode ? "Wheel" : "Type"}
                </button>
              </div>

              {manualMode ? (
                <input
                  type="time"
                  value={selectedHour !== null ? `${pad(selectedHour)}:${pad(selectedMinute)}` : ""}
                  onChange={handleManualTimeChange}
                  className="input"
                />
              ) : (
                <div className="flex items-center justify-center gap-1.5">
                  <WheelColumn options={hours} selected={selectedHour} onSelect={selectHour} formatOption={(h) => pad(h)} />
                  <span className="text-lg font-bold text-slate-400">:</span>
                  <WheelColumn options={minutes} selected={selectedMinute} onSelect={selectMinute} formatOption={(m) => pad(m)} />
                </div>
              )}
            </div>
          </div>

          <div className="p-3 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setOpen(false)} className="btn-primary w-full">
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DateTimePicker;