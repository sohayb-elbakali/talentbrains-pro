import { useEffect, useMemo, useRef, useState } from "react";
import { MagnifyingGlass, Plus, X } from "@phosphor-icons/react";

const LANGUAGES = [
  "English", "Arabic", "French", "Spanish", "German", "Portuguese", "Italian", "Dutch",
  "Chinese", "Japanese", "Korean", "Hindi", "Urdu", "Bengali", "Russian", "Turkish",
  "Polish", "Ukrainian", "Swedish", "Norwegian", "Danish", "Finnish", "Greek", "Hebrew",
  "Persian", "Indonesian", "Malay", "Thai", "Vietnamese", "Tagalog", "Swahili", "Amazigh",
  "Romanian", "Czech", "Hungarian",
];
const POPULAR = ["English", "Arabic", "French", "Spanish", "German", "Chinese"];

interface LanguagePickerProps {
  value: string[];
  onChange: (languages: string[]) => void;
  max?: number;
}

/** Selected languages as removable chips, plus a search box to add more (or a custom one). */
export default function LanguagePicker({ value, onChange, max = 10 }: LanguagePickerProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const taken = useMemo(() => new Set(value.map((l) => l.toLowerCase())), [value]);
  const full = value.length >= max;
  const q = query.trim().toLowerCase();

  const matches = LANGUAGES.filter((l) => !taken.has(l.toLowerCase()) && l.toLowerCase().includes(q)).slice(0, 8);
  const canAddCustom = q.length > 1 && !LANGUAGES.some((l) => l.toLowerCase() === q) && !taken.has(q);
  const options = [...matches, ...(canAddCustom ? [query.trim()] : [])];
  const popular = POPULAR.filter((l) => !taken.has(l.toLowerCase()));

  const add = (lang: string) => {
    if (full || taken.has(lang.toLowerCase())) return;
    const nice = lang.charAt(0).toUpperCase() + lang.slice(1);
    onChange([...value, nice]);
    setQuery("");
    setActive(0);
  };
  const remove = (lang: string) => onChange(value.filter((l) => l !== lang));

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const opt = options[active] ?? options[0];
      if (opt) add(opt);
    } else if (e.key === "Backspace" && query === "" && value.length > 0) {
      remove(value[value.length - 1]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="space-y-3">
      <div ref={boxRef} className="relative">
        <div className="flex flex-wrap items-center gap-1.5 min-h-10 rounded-lg border border-slate-300 bg-white px-2 py-1.5 hover:border-slate-400 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
          {value.map((lang) => (
            <span
              key={lang}
              className="inline-flex items-center gap-1 h-7 pl-2.5 pr-1 rounded-md bg-slate-100 border border-slate-200 text-sm text-slate-800"
            >
              {lang}
              <button
                type="button"
                onClick={() => remove(lang)}
                aria-label={`Remove ${lang}`}
                className="w-5 h-5 flex items-center justify-center rounded text-slate-500 hover:text-red-600 hover:bg-red-50"
              >
                <X size={12} weight="bold" />
              </button>
            </span>
          ))}
          <div className="relative flex-1 min-w-[9rem]">
            {value.length === 0 && (
              <MagnifyingGlass size={16} className="absolute left-1 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
            )}
            <input
              type="text"
              value={query}
              disabled={full}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
                setActive(0);
              }}
              onFocus={() => setOpen(true)}
              onKeyDown={onKeyDown}
              placeholder={full ? `Up to ${max} languages` : value.length ? "Add another…" : "Search languages"}
              role="combobox"
              aria-label="Add a language"
              aria-expanded={open && q.length > 0 && options.length > 0}
              aria-controls="language-options"
              className={`w-full h-7 bg-transparent text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none disabled:cursor-not-allowed ${
                value.length === 0 ? "pl-7" : "pl-1"
              }`}
            />
          </div>
        </div>

        {open && q && options.length > 0 && (
          <ul
            id="language-options"
            role="listbox"
            className="absolute z-30 mt-1 w-full rounded-lg border border-slate-300 bg-white shadow-lg py-1 max-h-60 overflow-auto"
          >
            {options.map((opt, i) => (
              <li key={opt} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => add(opt)}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-left text-sm ${
                    i === active ? "bg-blue-50 text-primary" : "text-slate-800"
                  }`}
                >
                  <Plus size={14} weight="bold" className="flex-shrink-0" />
                  {LANGUAGES.includes(opt) ? opt : <span>Add "{opt}"</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!full && popular.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-600">Quick add:</span>
          {popular.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => add(l)}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full border border-slate-300 bg-white text-sm text-slate-700 hover:border-primary hover:text-primary hover:bg-blue-50 transition-colors"
            >
              <Plus size={12} weight="bold" />
              {l}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
