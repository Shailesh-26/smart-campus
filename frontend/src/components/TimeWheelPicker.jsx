import { useState, useRef, useEffect } from "react";
import WheelColumn from "./WheelColumn";

function pad(n) { return String(n).padStart(2, "0"); }

function TimeWheelPicker({ value, onChange, label }) {
  const [open, setOpen] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const wrapperRef = useRef(null);

  const [hourStr, minuteStr] = value ? value.split(":") : ["", ""];
  const selectedHour = hourStr !== "" ? Number(hourStr) : null;
  const selectedMinute = minuteStr !== "" ? Number(minuteStr) : null;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const selectHour = (h) => onChange(`${pad(h)}:${pad(selectedMinute ?? 0)}`);
  const selectMinute = (m) => onChange(`${pad(selectedHour ?? 9)}:${pad(m)}`);
  const handleManualChange = (e) => onChange(e.target.value);

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const minutes = [0, 15, 30, 45];

  return (
    <div className="relative" ref={wrapperRef}>
      {label && <label className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 block">{label}</label>}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="input w-full text-left flex items-center justify-between"
      >
        <span className={value ? "text-slate-900 dark:text-white" : "text-slate-400 dark:text-slate-500"}>
          {value || "Select time"}
        </span>
        <span className="text-slate-400">🕐</span>
      </button>

      {open && (
        <div className="absolute z-50 mt-2 w-64 rounded-xl shadow-2xl overflow-hidden
          bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 animate-fade-in">
          <div className="flex items-center justify-between p-3 border-b border-slate-100 dark:border-slate-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Time</p>
            <button
              type="button"
              onClick={() => setManualMode((m) => !m)}
              className="text-xs text-brand-600 dark:text-brand-400 hover:underline font-medium"
            >
              {manualMode ? "Use wheel instead" : "Type manually instead"}
            </button>
          </div>

          <div className="p-4">
            {manualMode ? (
              <input type="time" value={value || ""} onChange={handleManualChange} className="input" />
            ) : (
              <div className="flex items-center justify-center gap-2">
                <WheelColumn options={hours} selected={selectedHour} onSelect={selectHour} formatOption={(h) => pad(h)} />
                <span className="text-lg font-bold text-slate-400">:</span>
                <WheelColumn options={minutes} selected={selectedMinute} onSelect={selectMinute} formatOption={(m) => pad(m)} />
              </div>
            )}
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

export default TimeWheelPicker;