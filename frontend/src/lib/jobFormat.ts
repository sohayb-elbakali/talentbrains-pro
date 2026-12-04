/** Display helpers shared by the talent and company job pages. */

export interface SalaryFields {
  salary_min?: number | null;
  salary_max?: number | null;
  currency?: string | null;
}

/** "full_time" -> "Full Time" */
export const pretty = (v?: string | null) =>
  v ? v.replace(/[_-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "";

export function money(n: number, currency = "USD") {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
      notation: n >= 10000 ? "compact" : "standard",
    }).format(n);
  } catch {
    return `${currency} ${n.toLocaleString()}`;
  }
}

export function salaryText(job: SalaryFields): string | null {
  const c = job.currency || "USD";
  const { salary_min: min, salary_max: max } = job;
  if (min && max) return min === max ? money(min, c) : `${money(min, c)} – ${money(max, c)}`;
  if (min) return `From ${money(min, c)}`;
  if (max) return `Up to ${money(max, c)}`;
  return null;
}

export function timeAgo(value?: string | null) {
  if (!value) return "";
  const diff = Date.now() - new Date(value).getTime();
  const days = Math.floor(diff / 86_400_000);
  if (Number.isNaN(days)) return "";
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months > 1 ? "s" : ""} ago`;
  return new Date(value).toLocaleDateString(undefined, { month: "short", year: "numeric" });
}

export function longDate(value?: string | null) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

/** `remote_allowed` as words people understand. */
export function workplace(remote?: boolean | null) {
  if (remote === undefined || remote === null) return "";
  return remote ? "Remote-friendly" : "On-site";
}

export const EMPLOYMENT_TYPES = [
  { value: "full_time", label: "Full-time" },
  { value: "part_time", label: "Part-time" },
  { value: "contract", label: "Contract" },
  { value: "freelance", label: "Freelance" },
  { value: "internship", label: "Internship" },
] as const;

export const EXPERIENCE_LEVELS = [
  { value: "entry", label: "Entry level" },
  { value: "junior", label: "Junior" },
  { value: "mid", label: "Mid level" },
  { value: "senior", label: "Senior" },
  { value: "lead", label: "Lead" },
  { value: "executive", label: "Executive" },
] as const;

export const SKILL_LEVELS = ["", "Beginner", "Basic", "Intermediate", "Advanced", "Expert"];
