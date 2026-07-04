import { useRef, useEffect } from "react";

function WheelColumn({ options, selected, onSelect, formatOption }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (selected == null || !containerRef.current) return;
    const el = containerRef.current.querySelector(`[data-value="${selected}"]`);
    if (el) el.scrollIntoView({ block: "center", behavior: "auto" });
  }, []);

  return (
    <div className="relative h-40 w-14">
      <div className="absolute top-0 left-0 right-0 h-10 bg-gradient-to-b from-white dark:from-slate-900 to-transparent pointer-events-none z-10" />
      <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-white dark:from-slate-900 to-transparent pointer-events-none z-10" />
      <div
        ref={containerRef}
        className="h-40 overflow-y-auto scroll-smooth py-16 [&::-webkit-scrollbar]:w-1"
      >
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            data-value={opt}
            onClick={(e) => {
              onSelect(opt);
              e.currentTarget.scrollIntoView({ block: "center", behavior: "smooth" });
            }}
            className={`w-full h-8 flex items-center justify-center text-sm transition-all duration-150 ${
              opt === selected
                ? "text-brand-600 dark:text-brand-400 font-bold text-base"
                : "text-slate-400 dark:text-slate-500"
            }`}
          >
            {formatOption(opt)}
          </button>
        ))}
      </div>
    </div>
  );
}

export default WheelColumn;