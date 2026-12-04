import {
  Briefcase,
  Buildings,
  CalendarBlank,
  CaretRight,
  ChartBar,
  ClockCounterClockwise,
  CurrencyDollar,
  Eye,
  Globe,
  MapPin,
  Pause,
  PencilSimple,
  Play,
  Sparkle,
  Trash,
  Users,
} from "@phosphor-icons/react";
import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { notify } from "../../utils/notify";
import { db } from "../../lib/supabase/index";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import BackButton from "../../components/ui/BackButton";
import ConfirmationModal from "../../components/ui/ConfirmationModal";
import JobSkillsList from "../../components/jobs/JobSkillsList";
import { longDate, pretty, salaryText, timeAgo, workplace } from "../../lib/jobFormat";

interface Job {
  id: string;
  title: string;
  description: string;
  location?: string;
  employment_type?: string;
  experience_level?: string;
  remote_allowed?: boolean;
  salary_min?: number;
  salary_max?: number;
  currency?: string;
  status: string;
  created_at: string;
  updated_at: string;
  views_count?: number;
  applications_count: number;
  company_name?: string | null;
  avatar_url?: string | null;
}

const STATUS: Record<string, { label: string; dot: string; note: string }> = {
  active: { label: "Live", dot: "bg-emerald-500", note: "Visible to talents and accepting applications" },
  paused: { label: "Paused", dot: "bg-slate-400", note: "Hidden from talents; existing applicants are kept" },
  draft: { label: "Draft", dot: "bg-slate-300", note: "Not published yet" },
  closed: { label: "Closed", dot: "bg-slate-300", note: "No longer accepting applications" },
  expired: { label: "Expired", dot: "bg-slate-300", note: "The application deadline has passed" },
};

const JobDetailPage: React.FC = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [jobSkills, setJobSkills] = useState<any[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const fetchJob = async () => {
      if (!jobId) return;
      try {
        const { data, error } = await db.getJob(jobId);
        if (error) {
          notify.showError("Failed to load job details");
          return;
        }
        if (data) {
          const { data: appCount } = await db.getJobApplicationCount(jobId);
          setJob({ ...data, applications_count: appCount || 0 });
        }
        const { data: skillsData } = await db.getJobSkills(jobId);
        setJobSkills(skillsData || []);
      } catch {
        notify.showError("An unexpected error occurred");
      } finally {
        setLoading(false);
      }
    };
    fetchJob();
  }, [jobId]);

  const handleDelete = async () => {
    if (!jobId) return;
    setBusy(true);
    try {
      const { error } = await db.deleteJob(jobId);
      if (error) {
        notify.showError("Failed to delete job");
        return;
      }
      notify.showSuccess("Job deleted");
      navigate("/company/jobs");
    } catch {
      notify.showError("An unexpected error occurred");
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!job) return;
    const newStatus = job.status === "active" ? "paused" : "active";
    setBusy(true);
    try {
      const { error } = await db.updateJob(job.id, { status: newStatus });
      if (error) {
        notify.showError("Failed to update job status");
        return;
      }
      setJob({ ...job, status: newStatus });
      notify.showSuccess(newStatus === "active" ? "Job is live again" : "Job paused");
    } catch {
      notify.showError("An unexpected error occurred");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading job…" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
          <BackButton fallback="/company/jobs" label="All jobs" preferFallback />
          <div className="mt-16 text-center">
            <h2 className="text-xl font-semibold text-slate-900">This job doesn't exist</h2>
            <p className="text-sm text-slate-600 mt-1">It may have been deleted.</p>
          </div>
        </div>
      </div>
    );
  }

  const status = STATUS[job.status] ?? { label: pretty(job.status), dot: "bg-slate-300", note: "" };
  const salary = salaryText(job);
  const isActive = job.status === "active";

  const details = [
    { icon: CurrencyDollar, label: "Salary", value: salary || "Not disclosed" },
    { icon: Briefcase, label: "Job type", value: pretty(job.employment_type) },
    { icon: ChartBar, label: "Experience", value: pretty(job.experience_level) },
    { icon: Globe, label: "Workplace", value: workplace(job.remote_allowed) },
    { icon: MapPin, label: "Location", value: job.location },
    { icon: CalendarBlank, label: "Posted", value: longDate(job.created_at) },
    { icon: ClockCounterClockwise, label: "Last updated", value: timeAgo(job.updated_at) },
  ].filter((d) => d.value);

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {/* Top bar: back on the left, actions on the right */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <BackButton fallback="/company/jobs" label="All jobs" />
          <div className="flex items-center gap-2">
            <button
              onClick={handleToggleStatus}
              disabled={busy}
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 hover:border-slate-400 disabled:opacity-50 transition-colors"
            >
              {isActive ? <Pause size={16} /> : <Play size={16} />}
              {isActive ? "Pause" : "Publish"}
            </button>
            <Link
              to={`/company/jobs/${job.id}/edit`}
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 hover:border-slate-400 transition-colors"
            >
              <PencilSimple size={16} />
              Edit
            </Link>
            <button
              onClick={() => setConfirmDelete(true)}
              disabled={busy}
              aria-label="Delete job"
              title="Delete job"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 hover:border-red-300 disabled:opacity-50 transition-colors"
            >
              <Trash size={16} />
            </button>
          </div>
        </div>

        {/* Header */}
        <section className="bg-white rounded-xl border border-slate-300 shadow-sm p-6 mb-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden flex-shrink-0">
              {job.avatar_url ? (
                <img src={job.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <Buildings size={26} className="text-slate-500" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm">
                <span className={`w-2 h-2 rounded-full ${status.dot}`} />
                <span className="font-medium text-slate-900">{status.label}</span>
                {status.note && <span className="hidden sm:inline text-slate-500">· {status.note}</span>}
              </div>
              <h1 className="text-2xl font-semibold text-slate-900 leading-tight mt-1">{job.title}</h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-sm text-slate-600">
                {job.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={16} className="text-slate-500" /> {job.location}
                  </span>
                )}
                {job.employment_type && (
                  <span className="inline-flex items-center gap-1.5">
                    <Briefcase size={16} className="text-slate-500" /> {pretty(job.employment_type)}
                  </span>
                )}
                {workplace(job.remote_allowed) && (
                  <span className="inline-flex items-center gap-1.5">
                    <Globe size={16} className="text-slate-500" /> {workplace(job.remote_allowed)}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <CalendarBlank size={16} className="text-slate-500" /> Posted {timeAgo(job.created_at)}
                </span>
              </div>
            </div>
          </div>

          {/* Performance strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
            {[
              {
                to: "/company/analytics",
                icon: Eye,
                label: "Views",
                value: job.views_count ?? 0,
                action: "See analytics",
                tone: "bg-slate-100 border-slate-300 hover:border-slate-400 hover:bg-slate-200/60",
                badge: "bg-slate-800 text-white",
                text: "text-slate-700",
              },
              {
                to: `/company/applicants?job=${job.id}`,
                icon: Users,
                label: "Applicants",
                value: job.applications_count,
                action: "Review",
                tone: "bg-blue-50 border-blue-200 hover:border-blue-400 hover:bg-blue-100/70",
                badge: "bg-blue-600 text-white",
                text: "text-blue-700",
              },
              {
                to: "/company/analytics",
                icon: ChartBar,
                label: "Conversion",
                value: job.views_count ? `${Math.round((job.applications_count / job.views_count) * 100)}%` : "—",
                action: "Views → applicants",
                tone: "bg-emerald-50 border-emerald-200 hover:border-emerald-400 hover:bg-emerald-100/70",
                badge: "bg-emerald-600 text-white",
                text: "text-emerald-700",
              },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <Link
                  key={s.label}
                  to={s.to}
                  className={`group flex items-center gap-3 rounded-xl border px-4 py-3 shadow-sm transition-all hover:shadow-md ${s.tone}`}
                >
                  <span className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${s.badge}`}>
                    <Icon size={20} weight="bold" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-slate-700">{s.label}</span>
                    <span className="block text-2xl font-semibold text-slate-900 tabular-nums">{s.value}</span>
                  </span>
                  <span className={`text-sm font-medium ${s.text} flex items-center gap-1 whitespace-nowrap`}>
                    <span className="hidden md:inline">{s.action}</span>
                    <CaretRight size={14} weight="bold" className="transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
          {/* Main */}
          <main className="space-y-6 min-w-0">
            <section className="bg-white rounded-xl border border-slate-300 shadow-sm p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-3">About the role</h2>
              <div className="text-[15px] leading-7 text-slate-700 whitespace-pre-wrap break-words max-w-prose">
                {job.description || "No description yet."}
              </div>
            </section>

            <section className="bg-white rounded-xl border border-slate-300 shadow-sm p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Skills</h2>
                  <p className="text-sm text-slate-600 mt-0.5">Used to rank matching talent for this job.</p>
                </div>
                <Link
                  to={`/company/jobs/${job.id}/edit`}
                  className="text-sm font-medium text-primary hover:text-primary/80 whitespace-nowrap"
                >
                  Edit skills
                </Link>
              </div>
              {jobSkills.length > 0 ? (
                <JobSkillsList rows={jobSkills} />
              ) : (
                <p className="text-sm text-slate-600 rounded-lg border border-dashed border-slate-300 p-4 text-center">
                  No skills added. Add a few so we can find matching talent.
                </p>
              )}
            </section>
          </main>

          {/* Sidebar */}
          <aside className="lg:sticky lg:top-6 space-y-4">
            <div className="bg-white rounded-xl border border-slate-300 shadow-sm p-5">
              <h3 className="text-sm font-semibold text-slate-900">Hiring</h3>
              <p className="text-sm text-slate-600 mt-0.5">
                {job.applications_count === 0
                  ? "No applicants yet."
                  : `${job.applications_count} ${job.applications_count === 1 ? "person has" : "people have"} applied.`}
              </p>
              <div className="mt-4 space-y-2">
                <Link
                  to={`/company/applicants?job=${job.id}`}
                  className="flex items-center justify-center gap-2 w-full h-10 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors"
                >
                  <Users size={16} />
                  Review applicants
                </Link>
                <Link
                  to={`/company/matches?job_id=${job.id}`}
                  className="flex items-center justify-center gap-2 w-full h-10 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 hover:border-slate-400 transition-colors"
                >
                  <Sparkle size={16} />
                  Find matching talent
                </Link>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-300 shadow-sm p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Details</h3>
              <dl className="space-y-3">
                {details.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-center justify-between gap-3 text-sm">
                    <dt className="flex items-center gap-2 text-slate-600">
                      <Icon size={16} className="text-slate-500" />
                      {label}
                    </dt>
                    <dd className="font-medium text-slate-900 text-right truncate">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </aside>
        </div>
      </div>

      <ConfirmationModal
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        type="danger"
        title="Delete this job?"
        message={
          <>
            <span className="font-medium text-slate-900">{job.title}</span> will be permanently removed and
            talents will no longer see it. This can't be undone.
          </>
        }
        confirmText="Delete job"
        cancelText="Keep job"
      />
    </div>
  );
};

export default JobDetailPage;
