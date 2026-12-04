import { SKILL_LEVELS } from "../../lib/jobFormat";

/** Talent skills grouped Primary / Other, each with a level label, years and a 5-step meter. */
export default function TalentSkillsList({ skills }: { skills: any[] }) {
  const rows = (skills || []).map((s) => ({
    id: String(s.skill_id || s.id || s.name || s.skill_name),
    name: s.skill_name || s.name || "Skill",
    level: Math.max(1, Math.min(5, s.proficiency_level || 3)),
    years: Number(s.years_of_experience) || 0,
    primary: !!s.is_primary,
  }));
  const groups = [
    { title: "Primary skills", list: rows.filter((r) => r.primary) },
    { title: rows.some((r) => r.primary) ? "Other skills" : "Skills", list: rows.filter((r) => !r.primary) },
  ].filter((g) => g.list.length > 0);

  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
            {g.title} · {g.list.length}
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {g.list.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-3 h-10 px-3 rounded-lg border border-slate-200 bg-slate-50"
                title={`${s.name}: ${SKILL_LEVELS[s.level]}${s.years ? `, ${s.years} yrs` : ""}`}
              >
                <span className="text-sm font-medium text-slate-800 truncate">{s.name}</span>
                <span className="flex items-center gap-2 flex-shrink-0">
                  <span className="hidden sm:inline text-xs text-slate-500">
                    {SKILL_LEVELS[s.level]}
                    {s.years ? ` · ${s.years} yr${s.years === 1 ? "" : "s"}` : ""}
                  </span>
                  <span className="flex items-center gap-0.5" aria-label={SKILL_LEVELS[s.level]}>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <span key={i} className={`w-1.5 h-3 rounded-sm ${i <= s.level ? "bg-primary" : "bg-slate-200"}`} />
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
