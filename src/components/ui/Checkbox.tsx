import { memo, useEffect, useRef } from "react";
import { cn } from "../../lib/cn";

interface CheckboxProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: React.ReactNode;
  className?: string;
  disabled?: boolean;
}

export const Checkbox = memo(function Checkbox({ checked, onChange, label, className, disabled }: CheckboxProps) {
  const boxRef = useRef<HTMLButtonElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!checked) return;
    const el = boxRef.current;
    if (!el) return;
    // Retrigger the pop animation.
    el.classList.remove("animate-check");
    void el.offsetWidth;
    el.classList.add("animate-check");
  }, [checked]);

  return (
    <label className={cn("inline-flex items-center gap-2 cursor-pointer select-none", disabled && "opacity-40 cursor-not-allowed", className)}>
      <button
        ref={boxRef}
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={() => !disabled && onChange(!checked)}
        className={cn(
          "w-[18px] h-[18px] border border-on-surface bg-surface inline-flex items-center justify-center transition-colors",
          checked && "bg-on-surface",
        )}
      >
        {checked && (
          <svg viewBox="0 0 10 10" className="w-3 h-3 text-surface" fill="none" stroke="currentColor" strokeWidth={2.2}>
            <path
              d="M1.5 5 L4 7.5 L8.5 2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="12"
              className="animate-strike"
            />
          </svg>
        )}
      </button>
      {label && <span>{label}</span>}
    </label>
  );
});
