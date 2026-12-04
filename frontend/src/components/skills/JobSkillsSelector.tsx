import { useEffect, useMemo, useRef, useState } from "react";
import { CaretDown, MagnifyingGlass, Plus, X } from "@phosphor-icons/react";
import { db } from "../../lib/supabase/index";

interface JobSkill {
    skill_id: string;
    skill_name: string;
    proficiency_level: number;
    is_required: boolean;
}

interface JobSkillsSelectorProps {
    selectedSkills: JobSkill[];
    onChange: (skills: JobSkill[]) => void;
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
 * Each added skill is one row: Required / Nice to have, and the minimum level.
 */
export default function JobSkillsSelector({ selectedSkills, onChange, maxSkills = 15 }: JobSkillsSelectorProps) {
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

    // Close the suggestion list when clicking outside
    useEffect(() => {
        const onDown = (e: MouseEvent) => {
            if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("mousedown", onDown);
        return () => document.removeEventListener("mousedown", onDown);
    }, []);

    const taken = useMemo(
        () => new Set(selectedSkills.map((s) => s.skill_name.toLowerCase())),
        [selectedSkills]
    );
    const full = selectedSkills.length >= maxSkills;
    const q = query.trim().toLowerCase();

    const suggestions = useMemo(
        () => available.filter((s) => !taken.has(s.name.toLowerCase()) && s.name.toLowerCase().includes(q)).slice(0, 8),
        [available, taken, q]
    );
    const exactExists = available.some((s) => s.name.toLowerCase() === q);
    const canAddCustom = q.length > 0 && !exactExists && !taken.has(q);
    // Options shown in the dropdown: matching skills, then "Add <typed>"
    const options = [
        ...suggestions.map((s) => ({ name: s.name, id: s.id as string | undefined })),
        ...(canAddCustom ? [{ name: query.trim(), id: undefined }] : []),
    ];

    const quickPicks = available.filter((s) => !taken.has(s.name.toLowerCase())).slice(0, QUICK_PICKS);

    const add = (name: string, id?: string) => {
        if (full || taken.has(name.toLowerCase())) return;
        onChange([...selectedSkills, { skill_id: id || name, skill_name: name, proficiency_level: 3, is_required: true }]);
        setQuery("");
        setActive(0);
    };

    const update = (name: string, patch: Partial<JobSkill>) =>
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
            e.preventDefault(); // never submit the job form from here
            const opt = options[active] ?? options[0];
            if (opt) add(opt.name, opt.id);
        } else if (e.key === "Escape") {
            setOpen(false);
        }
    };

    return (
        <div className="space-y-4">
            {/* Search / add */}
            <div ref={boxRef} className="relative">
                <MagnifyingGlass
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                />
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
                    placeholder={full ? `You've reached ${maxSkills} skills` : "Type a skill, e.g. React, Python, Figma…"}
                    role="combobox"
                    aria-expanded={open && options.length > 0}
                    aria-controls="skill-options"
                    className="w-full h-10 rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 hover:border-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:bg-slate-50"
                />

                {open && q && options.length > 0 && (
                    <ul
                        id="skill-options"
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
                                    {opt.id ? opt.name : <span>Add “{opt.name}”</span>}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {/* Quick picks */}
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

            {/* Selected */}
            {selectedSkills.length > 0 ? (
                <div className="rounded-lg border border-slate-300 divide-y divide-slate-200">
                    <div className="flex items-center justify-between px-4 py-2 bg-slate-50 rounded-t-lg text-sm text-slate-600">
                        <span>
                            {selectedSkills.length} of {maxSkills} skills
                        </span>
                        <span className="hidden sm:block">Minimum level</span>
                    </div>
                    {selectedSkills.map((skill) => (
                        <div
                            key={skill.skill_name}
                            className="flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-2 px-4 py-3"
                        >
                            <span className="flex-1 min-w-[8rem] text-sm font-medium text-slate-900">
                                {skill.skill_name}
                            </span>

                            {/* Required / nice to have */}
                            <div className="inline-flex rounded-lg border border-slate-300 p-0.5 bg-slate-50" role="group">
                                {[
                                    { v: true, label: "Required" },
                                    { v: false, label: "Nice to have" },
                                ].map((o) => (
                                    <button
                                        key={o.label}
                                        type="button"
                                        aria-pressed={skill.is_required === o.v}
                                        onClick={() => update(skill.skill_name, { is_required: o.v })}
                                        className={`h-7 px-2.5 rounded-md text-sm transition-colors ${
                                            skill.is_required === o.v
                                                ? o.v
                                                    ? "bg-primary text-white font-medium"
                                                    : "bg-white text-slate-900 font-medium shadow-sm"
                                                : "text-slate-600 hover:text-slate-900"
                                        }`}
                                    >
                                        {o.label}
                                    </button>
                                ))}
                            </div>

                            {/* Level */}
                            <div className="relative">
                                <select
                                    aria-label={`Minimum level for ${skill.skill_name}`}
                                    value={skill.proficiency_level}
                                    onChange={(e) =>
                                        update(skill.skill_name, { proficiency_level: Number(e.target.value) })
                                    }
                                    className="h-8 appearance-none rounded-lg border border-slate-300 bg-white pl-3 pr-8 text-sm text-slate-800 hover:border-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 cursor-pointer"
                                >
                                    {LEVELS.map((l) => (
                                        <option key={l.value} value={l.value}>
                                            {l.label}
                                        </option>
                                    ))}
                                </select>
                                <CaretDown
                                    size={12}
                                    weight="bold"
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                                />
                            </div>

                            <button
                                type="button"
                                onClick={() => remove(skill.skill_name)}
                                aria-label={`Remove ${skill.skill_name}`}
                                title="Remove"
                                className="w-8 h-8 flex items-center justify-center rounded-lg text-red-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                            >
                                <X size={16} weight="bold" />
                            </button>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-sm text-slate-500 rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center">
                    No skills yet. Type above or pick a popular one.
                </p>
            )}
        </div>
    );
}
