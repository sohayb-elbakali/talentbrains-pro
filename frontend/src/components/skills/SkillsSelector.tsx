import { useEffect, useMemo, useRef, useState } from "react";
import { CaretDown, MagnifyingGlass, Plus, Star, X } from "@phosphor-icons/react";
import { db } from "../../lib/supabase/index";

interface TalentSkill {
  skill_id: string;
  skill_name: string;
  proficiency_level: number;
  years_of_experience: number;
  is_primary: boolean;
}

interface SkillsSelectorProps {
  selectedSkills: TalentSkill[];
  onChange: (skills: TalentSkill[]) => void;
  maxSkills?: number;
}

const LEVELS = [
  { value: 1, label: "Beginner" },
  { value: 2, label: "Intermediate" },
  { value: 3, label: "Advanced" },
  { value: 4, label: "Expert" },
  { value: 5, label: "Master" },
];

const QUICK_PICKS = 10;

/**
 * Add skills by typing: pick a suggestion or press Enter to add what you typed.
 * Each skill is one row: star = primary skill, level, years, remove.
 */
export default function SkillsSelector({ selectedSkills, onChange, maxSkills = 15 }: SkillsSelectorProps) {
  const [available, setAvailable] = useState<{ id: string; name: string }[]>([]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    db.getSkills()
      .then(({ data, error }: any) => {
        if (!error && data) setAvailable(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const taken = useMemo(() => new Set(selectedSkills.map((s) => s.skill_name.toLowerCase())), [selectedSkills]);
  const full = selectedSkills.length >= maxSkills;
  const q = query.trim().toLowerCase();

  const suggestions = useMemo(
    () => available.filter((s) => !taken.has(s.name.toLowerCase()) && s.name.toLowerCase().includes(q)).slice(0, 8),
    [available, taken, q]
  );
  const canAddCustom = q.length > 0 && !available.some((s) => s.name.toLowerCase() === q) && !taken.has(q);
  const options = [
    ...suggestions.map((s) => ({ name: s.name, id: s.id as string | undefined })),
    ...(canAddCustom ? [{ name: query.trim(), id: undefined }] : []),
  ];
  const quickPicks = available.filter((s) => !taken.has(s.name.toLowerCase())).slice(0, QUICK_PICKS);

  const add = (name: string, id?: string) => {
    if (full || taken.has(name.toLowerCase())) return;
    onChange([
      ...selectedSkills,
      { skill_id: id || name, skill_name: name, proficiency_level: 3, years_of_experience: 0, is_primary: false },
    ]);
    setQuery("");
    setActive(0);
  };
  const update = (name: string, patch: Partial<TalentSkill>) =>
    onChange(selectedSkills.map((s) => (s.skill_name === name ? { ...s, ...patch } : s)));
  const remove = (name: string) => onChange(selectedSkills.filter((s) => s.skill_name !== name));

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
      if (opt) add(opt.name, opt.id);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="space-y-4">
      <div ref={boxRef} className="relative">
        <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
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
          placeholder={full ? `You've reached ${maxSkills} skills` : "Type a skill, e.g. React, Python, Figma"}
          role="combobox"
          aria-expanded={open && options.length > 0}
          aria-controls="talent-skill-options"
          className="w-full h-10 rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 hover:border-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:bg-slate-50"
        />
        {open && q && options.length > 0 && (
          <ul
            id="talent-skill-options"
            role="listbox"
            className="absolute z-30 mt-1 w-full rounded-lg border border-slate-300 bg-white shadow-lg py-1 max-h-64 overflow-auto"
          >
            {options.map((opt, i) => (
              <li key={`${opt.id ?? "custom"}-${opt.name}`} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => add(opt.name, opt.id)}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-left text-sm ${
                    i === active ? "bg-blue-50 text-primary" : "text-slate-800"
                  }`}
                >
                  <Plus size={14} weight="bold" className="flex-shrink-0" />
                  {opt.id ? opt.name : <span>Add "{opt.name}"</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!full && quickPicks.length > 0 && (
        <div>
          <p className="text-sm text-slate-600 mb-2">Popular skills</p>
          <div className="flex flex-wrap gap-2">
            {quickPicks.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => add(s.name, s.id)}
                className="inline-flex items-center gap-1 h-8 px-3 rounded-full border border-slate-300 bg-white text-sm text-slate-700 hover:border-primary hover:text-primary hover:bg-blue-50 transition-colors"
              >
                <Plus size={12} weight="bold" />
                {s.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedSkills.length > 0 ? (
        <div className="rounded-lg border border-slate-300 bg-white divide-y divide-slate-200">
          <div className="hidden sm:grid grid-cols-[minmax(0,1fr)_8.5rem_5.5rem_2rem] gap-3 px-4 py-2 bg-slate-50 rounded-t-lg text-sm text-slate-600">
            <span>
              {selectedSkills.length} of {maxSkills} skills &middot; <Star size={12} weight="fill" className="inline text-primary -mt-0.5" /> = main skill
            </span>
            <span>Level</span>
            <span>Years</span>
            <span />
          </div>
          {selectedSkills.map((skill) => (
            <div
              key={skill.skill_name}
              className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_8.5rem_5.5rem_2rem] items-center gap-x-3 gap-y-2 px-4 py-2.5"
            >
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => update(skill.skill_name, { is_primary: !skill.is_primary })}
                  aria-pressed={skill.is_primary}
                  aria-label={skill.is_primary ? `Unmark ${skill.skill_name} as main skill` : `Mark ${skill.skill_name} as main skill`}
                  title={skill.is_primary ? "Main skill" : "Mark as main skill"}
                  className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-slate-100 flex-shrink-0"
                >
                  <Star
                    size={16}
                    weight={skill.is_primary ? "fill" : "regular"}
                    className={skill.is_primary ? "text-primary" : "text-slate-400"}
                  />
                </button>
                <span className="text-sm font-medium text-slate-900 truncate">{skill.skill_name}</span>
              </div>

              <button
                type="button"
                onClick={() => remove(skill.skill_name)}
                aria-label={`Remove ${skill.skill_name}`}
                className="sm:hidden w-8 h-8 flex items-center justify-center rounded-lg text-red-500 hover:bg-red-50 justify-self-end"
              >
                <X size={16} weight="bold" />
              </button>

              <div className="relative">
                <select
                  aria-label={`Level for ${skill.skill_name}`}
                  value={skill.proficiency_level}
                  onChange={(e) => update(skill.skill_name, { proficiency_level: Number(e.target.value) })}
                  className="w-full h-8 appearance-none rounded-lg border border-slate-300 bg-white pl-3 pr-8 text-sm text-slate-800 hover:border-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 cursor-pointer"
                >
                  {LEVELS.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>
                <CaretDown size={12} weight="bold" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
              </div>

              <div className="relative">
                <input
                  type="number"
                  min={0}
                  max={50}
                  inputMode="numeric"
                  aria-label={`Years of ${skill.skill_name}`}
                  value={skill.years_of_experience || ""}
                  placeholder="0"
                  onChange={(e) =>
                    update(skill.skill_name, { years_of_experience: Math.max(0, Math.min(50, Number(e.target.value) || 0)) })
                  }
                  className="w-full h-8 rounded-lg border border-slate-300 bg-white pl-3 pr-8 text-sm text-slate-800 tabular-nums hover:border-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-500 pointer-events-none">yrs</span>
              </div>

              <button
                type="button"
                onClick={() => remove(skill.skill_name)}
                aria-label={`Remove ${skill.skill_name}`}
                title="Remove"
                className="hidden sm:flex w-8 h-8 items-center justify-center rounded-lg text-red-500 hover:text-red-600 hover:bg-red-50"
              >
                <X size={16} weight="bold" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-500 rounded-lg border border-dashed border-slate-300 bg-white px-4 py-6 text-center">
          No skills yet. Type above or pick a popular one.
        </p>
      )}
    </div>
  );
}
