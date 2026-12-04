import { CaretDown, MagnifyingGlass, X } from "@phosphor-icons/react";
import type { ReactNode } from "react";

/**
 * Shared filter primitives so every list in the app filters the same way:
 * a search field, a segmented control with counts, toggle chips, a sort select.
 */

export function SearchField({
  value,
  onChange,
  placeholder = "Search",
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <MagnifyingGlass
        size={16}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full h-9 pl-9 pr-8 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 inline-flex items-center justify-center rounded text-slate-500 hover:text-slate-800"
        >
          <X size={12} weight="bold" />
        </button>
      )}
    </div>
  );
}

export interface Segment {
  value: string;
  label: string;
  count?: number;
  dot?: string; // tailwind bg-* class
}

/**
 * Compact dropdown filter. The first segment is treated as the "no filter"
 * value; once something else is picked the control turns blue so it's
 * obvious a filter is active. The selected option's color dot is shown
 * beside the label (native <option>s can't render it).
 */
export function SelectFilter({
  segments,
  value,
  onChange,
  ariaLabel,
  icon,
  className = "",
}: {
  segments: Segment[];
  value: string;
  onChange: (v: string) => void;
  ariaLabel: string;
  icon?: ReactNode;
  className?: string;
}) {
  const active = segments.length > 0 && value !== segments[0].value;
  const current = segments.find((s) => s.value === value);
  const leading = current?.dot ? (
    <span className={`w-2 h-2 rounded-full ${current.dot}`} />
  ) : (
    icon
  );

  return (
    <div className={`relative ${className}`}>
      {leading && (
        <span className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center pointer-events-none text-slate-500">
          {leading}
        </span>
      )}
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`appearance-none w-full h-9 ${leading ? "pl-8" : "pl-3"} pr-9 rounded-lg border text-sm font-medium cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/15 transition-colors ${
          active
            ? "border-primary bg-blue-50 text-primary"
            : "border-slate-300 bg-white text-slate-800 hover:border-slate-400"
        }`}
      >
        {segments.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
            {s.count !== undefined ? ` (${s.count})` : ""}
          </option>
        ))}
      </select>
      <CaretDown
        size={14}
        weight="bold"
        className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${
          active ? "text-primary" : "text-slate-500"
        }`}
      />
    </div>
  );
}

export function ToggleChip({
  checked,
  onChange,
  disabled,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-2 h-9 pl-2.5 pr-3 rounded-lg border text-sm font-medium whitespace-nowrap transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
        checked
          ? "border-primary bg-blue-50 text-primary"
          : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"
      }`}
    >
      <span className={`relative w-7 h-4 rounded-full transition-colors ${checked ? "bg-primary" : "bg-slate-300"}`}>
        <span
          className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white shadow-sm transition-transform ${
            checked ? "translate-x-3" : ""
          }`}
        />
      </span>
      {children}
    </button>
  );
}

export function SortSelect<T extends string>({
  value,
  onChange,
  options,
  ariaLabel = "Sort",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  ariaLabel?: string;
}) {
  return (
    <div className="relative">
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="appearance-none h-9 pl-3 pr-9 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 cursor-pointer hover:border-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <CaretDown
        size={14}
        weight="bold"
        className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500"
      />
    </div>
  );
}
