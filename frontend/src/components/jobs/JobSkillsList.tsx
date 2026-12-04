import { useMemo } from "react";
import { SKILL_LEVELS } from "../../lib/jobFormat";

interface Skill {
  id: string;
  name: string;
  level: number;
  required: boolean;
}

/** Accepts rows from db.getJobSkills (or already-flattened skills). */
export function normalizeJobSkills(rows: any[]): Skill[] {
  return (rows || []).map((item: any) => ({
    id: String(item.skill?.id || item.skill_id || item.skill?.name || item.skill_name),
    name: item.skill?.name || item.skill_name || item.name || "Skill",
    level: Math.max(1, Math.min(5, item.proficiency_level || 3)),
    required: item.is_required !== undefined ? item.is_required : true,
  }));
}

/** Skills grouped into Required / Nice to have, each with a 5-step level meter. */
export default function JobSkillsList({ rows }: { rows: any[] }) {
  const skills = useMemo(() => normalizeJobSkills(rows), [rows]);
  const groups = [
    { title: "Required", list: skills.filter((s) => s.required) },
    { title: "Nice to have", list: skills.filter((s) => !s.required) },
  ].filter((g) => g.list.length > 0);

  if (skills.length === 0) return null;

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
            {group.title} · {group.list.length}
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {group.list.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-3 h-10 px-3 rounded-lg border border-slate-200 bg-slate-50"
                title={`${s.name}: ${SKILL_LEVELS[s.level]}`}
              >
                <span className="text-sm font-medium text-slate-800 truncate">{s.name}</span>
                <span className="flex items-center gap-2 flex-shrink-0">
                  <span className="hidden sm:inline text-xs text-slate-500">{SKILL_LEVELS[s.level]}</span>
                  <span className="flex items-center gap-0.5" aria-label={SKILL_LEVELS[s.level]}>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <span
                        key={i}
                        className={`w-1.5 h-3 rounded-sm ${i <= s.level ? "bg-primary" : "bg-slate-200"}`}
                      />
                    ))}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
