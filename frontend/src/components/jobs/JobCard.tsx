import { Briefcase, MapPin, ArrowUpRight } from "@phosphor-icons/react";
import React from "react";
import { Link } from "react-router-dom";
import CompanyLogo from "../profile/CompanyLogo";

export interface Job {
  id: string;
  title: string;
  company_name: string;
  location?: string;
  job_type?: string;
  employment_type?: string;
  salary_min?: number;
  salary_max?: number;
  avatar_url?: string | null;
  description?: string;
  requirements?: string;
  benefits?: string[];
  required_skills?: string[];
}

interface JobCardProps {
  job: Job;
  linkTo?: string;
  application?: any | null;
  onApply?: (job: Job) => void;
  onCancel?: (applicationId: string) => void;
  actionLoading?: boolean;
  matchScore?: number;
}

const STATUS: Record<string, { label: string; dot: string }> = {
  pending: { label: "Applied", dot: "bg-slate-400" },
  reviewed: { label: "Reviewed", dot: "bg-primary" },
  interview: { label: "Interview", dot: "bg-primary" },
  offer: { label: "Offer", dot: "bg-status-positive" },
  accepted: { label: "Accepted", dot: "bg-status-positive" },
  rejected: { label: "Not selected", dot: "bg-status-critical" },
  withdrawn: { label: "Withdrawn", dot: "bg-slate-300" },
};

const compact = (n: number) =>
  n >= 1000 ? `${Math.round(n / 1000)}k` : n.toLocaleString();

function formatSalary(min?: number, max?: number) {
  if (!min && !max) return null;
  if (min && max) return min === max ? `$${compact(min)}` : `$${compact(min)} – ${compact(max)}`;
  return `$${compact((min || max)!)}`;
}

/** Match score as a small progress ring: reads at a glance, no loud fill. */
function MatchRing({ score }: { score: number }) {
  const value = Math.max(0, Math.min(100, Math.round(score)));
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <div
      className="relative w-10 h-10 flex-shrink-0"
      title={`${value}% match`}
      aria-label={`${value}% match`}
    >
      <svg viewBox="0 0 36 36" className="w-10 h-10 -rotate-90">
        <circle cx="18" cy="18" r={r} fill="none" strokeWidth="3" className="stroke-slate-100" />
        <circle
          cx="18"
          cy="18"
          r={r}
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          className="stroke-primary"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold text-slate-900 tabular-nums">
        {value}
      </span>
    </div>
  );
}

export const JobCard: React.FC<JobCardProps> = ({
  job,
  linkTo,
  application,
  onCancel,
  actionLoading,
  matchScore,
}) => {
  const salary = formatSalary(job.salary_min, job.salary_max);
  const type = (job.job_type || job.employment_type)?.replace(/_/g, " ");
  const status = application ? STATUS[application.status] ?? STATUS.pending : null;
  const canWithdraw =
    application &&
    onCancel &&
    ["pending", "reviewed", "interview"].includes(application.status);

  return (
    <Link
      to={linkTo || `/jobs/${job.id}`}
      className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <article className="h-full flex flex-col bg-white rounded-xl border border-slate-300 shadow-sm p-5 transition-[border-color,box-shadow] group-hover:border-slate-400 group-hover:shadow-md">
        {/* Top: logo + title, match ring on the right */}
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg border border-slate-300 overflow-hidden bg-slate-50 flex items-center justify-center flex-shrink-0">
            <CompanyLogo avatarUrl={job.avatar_url} companyName={job.company_name} size="sm" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-slate-900 leading-snug line-clamp-2 group-hover:text-primary transition-colors">
              {job.title}
            </h3>
            <p className="text-sm text-slate-600 truncate">{job.company_name}</p>
          </div>
          {matchScore !== undefined && matchScore > 0 && !application && (
            <MatchRing score={matchScore} />
          )}
        </div>

        {/* Meta chips */}
        <div className="flex flex-wrap gap-1.5 mt-4">
          {job.location && (
            <span className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-slate-100 text-xs text-slate-600">
              <MapPin size={12} /> <span className="truncate max-w-[140px]">{job.location}</span>
            </span>
          )}
          {type && (
            <span className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-slate-100 text-xs text-slate-600 capitalize">
              <Briefcase size={12} /> {type}
            </span>
          )}
        </div>

        {/* Bottom row */}
        <div className="mt-auto pt-4 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-slate-900 tabular-nums">
            {salary ?? <span className="font-normal text-slate-500">Salary not listed</span>}
          </span>

          {status ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
              {status.label}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 group-hover:text-primary transition-colors">
              View <ArrowUpRight size={14} />
            </span>
          )}
        </div>

        {canWithdraw && (
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onCancel!(application.id);
            }}
            disabled={actionLoading}
            className="mt-3 w-full h-9 text-sm text-red-600 border border-red-200 hover:bg-red-50 rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {actionLoading ? "Withdrawing…" : "Withdraw"}
          </button>
        )}
      </article>
    </Link>
  );
};
