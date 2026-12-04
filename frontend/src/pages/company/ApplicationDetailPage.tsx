import {
  ArrowSquareOut,
  Briefcase,
  CalendarCheck,
  Check,
  CheckCircle,
  Clock,
  DownloadSimple,
  Envelope,
  Eye,
  FileText,
  GithubLogo,
  Globe,
  Handshake,
  LinkedinLogo,
  MapPin,
  Prohibit,
  User,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { notify } from "../../utils/notify";
import ConfirmationModal from "../../components/ui/ConfirmationModal";
import BackButton from "../../components/ui/BackButton";
import { useAuth } from "../../hooks/useAuth";
import { db } from "../../lib/supabase/index";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import { pretty, salaryText, timeAgo, longDate, SKILL_LEVELS } from "../../lib/jobFormat";

/** Talent skills in the same style as job skills: grouped, with a 5-step level meter. */
function TalentSkillsList({ skills }: { skills: any[] }) {
  const rows = skills.map((s) => ({
    id: String(s.skill_id || s.id || s.name),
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

interface ApplicationDetail {
  id: string;
  status: string;
  applied_at: string;
  cover_letter?: string;
  custom_resume_url?: string;
  job: { id: string; title: string; location?: string; salary_min?: number; salary_max?: number };
  talent: {
    id: string;
    title: string;
    bio: string;
    experience_level: string;
    location: string;
    availability_status: string;
    portfolio_url?: string;
    linkedin_url?: string;
    github_url?: string;
    profile: { id: string; email: string; full_name: string; avatar_url: string | null };
  };
}

type Tone = "primary" | "success" | "neutral" | "danger";

interface Action {
  to: string;
  label: string;
  hint: string;
  icon: React.ElementType;
  tone: Tone;
  confirm: { title: string; message: string; type: "info" | "warning" | "danger" | "success"; button: string };
}

const ACTIONS: Record<string, Action> = {
  reviewed: {
    to: "reviewed",
    label: "Mark as reviewed",
    hint: "Keep them on your shortlist for later.",
    icon: Eye,
    tone: "neutral",
    confirm: { title: "Mark as reviewed?", message: "The application moves to Reviewed.", type: "info", button: "Mark reviewed" },
  },
  interview: {
    to: "interview",
    label: "Invite to interview",
    hint: "They'll be notified that you want to talk.",
    icon: CalendarCheck,
    tone: "primary",
    confirm: { title: "Invite to interview?", message: "The candidate will be notified that you'd like to interview them.", type: "info", button: "Send invite" },
  },
  offer: {
    to: "offer",
    label: "Make an offer",
    hint: "They'll be notified and can accept it.",
    icon: Handshake,
    tone: "success",
    confirm: { title: "Make an offer?", message: "The candidate will be notified that you're offering them the job.", type: "success", button: "Send offer" },
  },
  accepted: {
    to: "accepted",
    label: "Mark as hired",
    hint: "Use this once they've accepted your offer.",
    icon: CheckCircle,
    tone: "success",
    confirm: { title: "Mark as hired?", message: "This closes the process for this candidate as hired.", type: "success", button: "Mark hired" },
  },
  rejected: {
    to: "rejected",
    label: "Reject",
    hint: "They'll be notified. This can't be undone.",
    icon: XCircle,
    tone: "danger",
    confirm: { title: "Reject this application?", message: "The candidate will be notified and the application will be closed. This can't be undone.", type: "danger", button: "Reject" },
  },
};

/** What a company can do next from each stage. Final stages have no actions. */
const NEXT: Record<string, string[]> = {
  pending: ["interview", "reviewed", "rejected"],
  reviewed: ["interview", "rejected"],
  interview: ["offer", "rejected"],
  offer: ["accepted", "rejected"],
  accepted: [],
  rejected: [],
  withdrawn: [],
};

const STEPS = [
  { key: "pending", label: "Applied" },
  { key: "reviewed", label: "Reviewed" },
  { key: "interview", label: "Interview" },
  { key: "offer", label: "Offer" },
  { key: "accepted", label: "Hired" },
];

const STATUS: Record<string, { label: string; dot: string; note: string }> = {
  pending: { label: "New", dot: "bg-slate-400", note: "Waiting for your review" },
  reviewed: { label: "Reviewed", dot: "bg-blue-300", note: "On your shortlist" },
  interview: { label: "Interview", dot: "bg-blue-600", note: "Invited to interview" },
  offer: { label: "Offer sent", dot: "bg-emerald-500", note: "Waiting for their answer" },
  accepted: { label: "Hired", dot: "bg-emerald-500", note: "Process complete" },
  rejected: { label: "Rejected", dot: "bg-red-400", note: "Application closed" },
  withdrawn: { label: "Withdrawn", dot: "bg-slate-300", note: "The candidate withdrew" },
};

const TONE: Record<Tone, string> = {
  primary: "bg-primary text-white hover:bg-primary/90 border-transparent",
  success: "bg-emerald-600 text-white hover:bg-emerald-700 border-transparent",
  neutral: "bg-white text-slate-800 border-slate-300 hover:bg-slate-50 hover:border-slate-400",
  danger: "bg-white text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300",
};

const initials = (name?: string) =>
  (name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");

const card = "bg-white rounded-xl border border-slate-300 shadow-sm";

const ApplicationDetailPage = () => {
  const { applicationId } = useParams<{ applicationId: string }>();
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [application, setApplication] = useState<ApplicationDetail | null>(null);
  const [talentSkills, setTalentSkills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Action | null>(null);

  useEffect(() => {
    if (!applicationId || !user || profile?.role !== "company") {
      navigate("/company/applicants");
      return;
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicationId, user, profile]);

  const load = async (quiet = false) => {
    try {
      if (!quiet) setLoading(true);
      setError(null);
      const { data, error: fetchError } = await db.getApplication(applicationId!);
      if (fetchError) throw new Error(fetchError.message);
      if (!data) throw new Error("Application not found");
      setApplication(data);
      if (data.talent?.id) {
        const { data: skills } = await db.getTalentSkills(data.talent.id);
        setTalentSkills(skills || []);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const applyAction = async () => {
    if (!application || !pending) return;
    const from = application.status;
    // Re-check against the allowed flow, in case the page is stale.
    if (!(NEXT[from] || []).includes(pending.to)) {
      notify.showError("That step isn't available for this application anymore.");
      setPending(null);
      return;
    }
    setBusy(true);
    try {
      const { error } = await db.moveApplicationStatus(application.id, from, pending.to);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["company-applicants"] });
      queryClient.invalidateQueries({ queryKey: ["company-applications"] });
      notify.showSuccess(`Moved to ${STATUS[pending.to]?.label ?? pretty(pending.to)}`);
    } catch (err: any) {
      notify.showError(err?.message || "Failed to update status");
    } finally {
      setBusy(false);
      setPending(null);
      load(true);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading application…" />
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
          <BackButton fallback="/company/applicants" label="Applicants" preferFallback />
          <div className="mt-16 text-center">
            <WarningCircle size={32} className="text-red-500 mx-auto mb-2" />
            <h2 className="text-xl font-semibold text-slate-900">Couldn't open this application</h2>
            <p className="text-sm text-slate-600 mt-1">{error || "It may have been removed."}</p>
          </div>
        </div>
      </div>
    );
  }

  const { talent, job } = application;
  const status = STATUS[application.status] ?? STATUS.pending;
  const actions = (NEXT[application.status] ?? []).map((k) => ACTIONS[k]);
  const [primary, ...secondary] = actions;
  const closed = application.status === "rejected" || application.status === "withdrawn";
  const stepIndex = STEPS.findIndex((s) => s.key === application.status);
  const salary = salaryText(job);

  const links = [
    talent.portfolio_url && { href: talent.portfolio_url, label: "Portfolio", icon: Globe },
    talent.linkedin_url && { href: talent.linkedin_url, label: "LinkedIn", icon: LinkedinLogo },
    talent.github_url && { href: talent.github_url, label: "GitHub", icon: GithubLogo },
  ].filter(Boolean) as { href: string; label: string; icon: React.ElementType }[];

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="mb-6">
          <BackButton fallback="/company/applicants" label="Applicants" />
        </div>

        {/* Candidate header */}
        <section className={`${card} p-6 mb-6`}>
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            {talent.profile.avatar_url ? (
              <img src={talent.profile.avatar_url} alt="" className="w-16 h-16 rounded-xl object-cover border border-slate-200" />
            ) : (
              <span className="w-16 h-16 rounded-xl bg-blue-50 border border-blue-100 text-primary text-xl font-semibold flex items-center justify-center">
                {initials(talent.profile.full_name)}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm">
                <span className={`w-2 h-2 rounded-full ${status.dot}`} />
                <span className="font-medium text-slate-900">{status.label}</span>
                <span className="text-slate-500">· {status.note}</span>
              </div>
              <h1 className="text-2xl font-semibold text-slate-900 mt-1">{talent.profile.full_name}</h1>
              <p className="text-base text-slate-700">{talent.title || "No title"}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-sm text-slate-600">
                {talent.experience_level && (
                  <span className="inline-flex items-center gap-1.5">
                    <User size={16} className="text-slate-500" /> {pretty(talent.experience_level)}
                  </span>
                )}
                {talent.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={16} className="text-slate-500" /> {talent.location}
                  </span>
                )}
                {talent.availability_status && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={16} className="text-slate-500" /> {pretty(talent.availability_status)}
                  </span>
                )}
              </div>
            </div>
            {links.length > 0 && (
              <div className="flex flex-wrap gap-2 sm:justify-end">
                {links.map((l) => {
                  const Icon = l.icon;
                  return (
                    <a
                      key={l.label}
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 hover:border-slate-400"
                    >
                      <Icon size={16} /> {l.label}
                      <ArrowSquareOut size={12} className="text-slate-500" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Progress */}
          <ol className="mt-6 grid grid-cols-5 gap-1" aria-label="Hiring progress">
            {STEPS.map((s, i) => {
              const done = !closed && stepIndex >= i;
              const current = !closed && stepIndex === i;
              return (
                <li key={s.key} className="min-w-0">
                  <div className={`h-1.5 rounded-full ${done ? (s.key === "accepted" || s.key === "offer" ? "bg-emerald-500" : "bg-primary") : "bg-slate-200"}`} />
                  <span className={`mt-2 flex items-center gap-1 text-sm truncate ${current ? "font-semibold text-slate-900" : done ? "text-slate-700" : "text-slate-500"}`}>
                    {done && !current && <Check size={12} weight="bold" className="text-slate-500 flex-shrink-0" />}
                    {s.label}
                  </span>
                </li>
              );
            })}
          </ol>
          {closed && (
            <p className="mt-3 text-sm text-slate-600 flex items-center gap-1.5">
              <Prohibit size={16} className={application.status === "rejected" ? "text-red-500" : "text-slate-500"} />
              {application.status === "rejected" ? "You rejected this application." : "The candidate withdrew this application."}
            </p>
          )}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
          {/* Main */}
          <main className="space-y-6 min-w-0 order-2 lg:order-1">
            <section className={`${card} p-6`}>
              <h2 className="text-base font-semibold text-slate-900 mb-3">About</h2>
              <p className="text-[15px] leading-7 text-slate-700 whitespace-pre-wrap break-words">
                {talent.bio || "They haven't written a bio yet."}
              </p>
            </section>

            {talentSkills.length > 0 && (
              <section className={`${card} p-6`}>
                <h2 className="text-base font-semibold text-slate-900 mb-4">Skills</h2>
                <TalentSkillsList skills={talentSkills} />
              </section>
            )}

            {application.cover_letter && (
              <section className={`${card} p-6`}>
                <h2 className="text-base font-semibold text-slate-900 mb-3">Cover letter</h2>
                <p className="text-[15px] leading-7 text-slate-700 whitespace-pre-wrap break-words">
                  {application.cover_letter}
                </p>
              </section>
            )}
          </main>

          {/* Sidebar */}
          <aside className="space-y-4 lg:sticky lg:top-20 order-1 lg:order-2">
            {/* Next step */}
            <section className={`${card} p-5`}>
              <h2 className="text-base font-semibold text-slate-900">Next step</h2>
              {primary ? (
                <>
                  <p className="text-sm text-slate-600 mt-1">{primary.hint}</p>
                  <button
                    onClick={() => setPending(primary)}
                    disabled={busy}
                    className={`mt-4 w-full inline-flex items-center justify-center gap-2 h-11 rounded-lg border text-sm font-semibold transition-colors disabled:opacity-60 ${TONE[primary.tone]}`}
                  >
                    <primary.icon size={18} weight="bold" />
                    {primary.label}
                  </button>
                  {secondary.length > 0 && (
                    <div className={`mt-2 grid gap-2 ${secondary.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                      {secondary.map((a) => (
                        <button
                          key={a.to}
                          onClick={() => setPending(a)}
                          disabled={busy}
                          title={a.hint}
                          className={`inline-flex items-center justify-center gap-1.5 h-10 rounded-lg border text-sm font-medium transition-colors disabled:opacity-60 ${TONE[a.tone]}`}
                        >
                          <a.icon size={16} />
                          {a.label}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-slate-600 mt-1">
                  {application.status === "accepted"
                    ? "This candidate is hired. Nothing else to do here."
                    : "This application is closed. No more actions are available."}
                </p>
              )}
            </section>

            {/* Applied for */}
            <section className={`${card} p-5`}>
              <h2 className="text-sm font-medium text-slate-600">Applied for</h2>
              <Link to={`/company/jobs/${job.id}`} className="mt-1 flex items-start gap-2 group">
                <Briefcase size={18} className="text-primary mt-0.5 flex-shrink-0" />
                <span className="text-base font-semibold text-slate-900 group-hover:text-primary">{job.title}</span>
              </Link>
              <dl className="mt-3 space-y-2 text-sm">
                {job.location && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-600">Location</dt>
                    <dd className="text-slate-900 text-right">{job.location}</dd>
                  </div>
                )}
                {salary && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-600">Salary</dt>
                    <dd className="text-slate-900 text-right">{salary}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-600">Applied</dt>
                  <dd className="text-slate-900 text-right" title={longDate(application.applied_at)}>
                    {timeAgo(application.applied_at)}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Resume & contact */}
            <section className={`${card} p-5 space-y-2`}>
              <h2 className="text-sm font-medium text-slate-600 mb-1">Resume & contact</h2>
              {application.custom_resume_url ? (
                <a
                  href={application.custom_resume_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 hover:border-slate-400"
                >
                  <DownloadSimple size={16} /> Download resume
                </a>
              ) : (
                <p className="flex items-center gap-2 text-sm text-slate-500">
                  <FileText size={16} /> No resume attached
                </p>
              )}
              <a
                href={`mailto:${talent.profile.email}`}
                className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 hover:border-slate-400 min-w-0"
                title={talent.profile.email}
              >
                <Envelope size={16} className="flex-shrink-0" />
                <span className="truncate">Email {talent.profile.full_name?.split(" ")[0] || "candidate"}</span>
              </a>
            </section>
          </aside>
        </div>
      </div>

      <ConfirmationModal
        isOpen={!!pending}
        onClose={() => !busy && setPending(null)}
        onConfirm={applyAction}
        title={pending?.confirm.title ?? ""}
        message={pending?.confirm.message ?? ""}
        type={pending?.confirm.type}
        confirmText={pending?.confirm.button ?? "Confirm"}
        cancelText="Cancel"
      />
    </div>
  );
};

export default ApplicationDetailPage;
