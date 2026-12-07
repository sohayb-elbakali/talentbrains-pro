import {
  ArrowClockwise,
  ArrowRight,
  Briefcase,
  CaretRight,
  ChartBar,
  Buildings,
  Plus,
  Sparkle,
  UsersThree,
  WifiX,
} from "@phosphor-icons/react";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, useUserData } from "../../hooks/useAuth";
import { useNetworkStatus } from "../../hooks/useNetworkResilience";
import { useCompanyDashboardData } from "../../hooks/useDashboardData";
import { db } from "../../lib/supabase/index";
import { pretty, timeAgo, workplace } from "../../lib/jobFormat";
import { DashboardSkeleton } from "../ui/Skeleton";

const card = "bg-white rounded-xl border border-slate-300 shadow-sm";

/* Soft, light palette: mid-tones only, so the chart reads calmly on white.
   Same hue family as the rest of the app (slate / blue / emerald / red). */
const PIPELINE = [
  { key: "pending", label: "New", statuses: ["pending"], color: "#CBD5E1" },
  { key: "reviewed", label: "Reviewed", statuses: ["reviewed"], color: "#93C5FD" },
  { key: "interview", label: "Interview", statuses: ["interview"], color: "#3B82F6" },
  { key: "offer", label: "Offer / Hired", statuses: ["offer", "accepted"], color: "#34D399" },
  { key: "rejected", label: "Rejected", statuses: ["rejected"], color: "#FCA5A5" },
];

const EASE = [0.16, 1, 0.3, 1] as const;

/* Donut + interactive legend. Hovering a stage lights its arc and shows
   its count in the middle; the other arcs fade back. */
function PipelineChart({ parts, total }: { parts: { key: string; label: string; n: number; color: string }[]; total: number }) {
  const [active, setActive] = useState<string | null>(null);
  const r = 60;
  const sw = 10;
  const c = 2 * Math.PI * r;
  const shown = parts.filter((p) => p.n > 0);
  const gap = shown.length > 1 ? sw + 4 : 0; // room for the rounded caps
  const focus = parts.find((p) => p.key === active);
  let offset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-8 min-w-0">
      <div className="relative w-48 h-48 flex-shrink-0">
        <svg viewBox="0 0 150 150" className="w-48 h-48 -rotate-90">
          <circle cx="75" cy="75" r={r} fill="none" strokeWidth={sw} stroke="#F1F5F9" />
          {shown.map((p, i) => {
            const len = (p.n / total) * c;
            const dash = Math.max(len - gap, 0.01);
            const seg = (
              <motion.circle
                key={p.key}
                cx="75"
                cy="75"
                r={r}
                fill="none"
                strokeWidth={sw}
                strokeLinecap="round"
                stroke={p.color}
                strokeDashoffset={-(offset + gap / 2)}
                initial={{ strokeDasharray: `0 ${c}` }}
                animate={{ strokeDasharray: `${dash} ${c}`, opacity: active && active !== p.key ? 0.25 : 1 }}
                transition={{ strokeDasharray: { duration: 0.9, delay: 0.1 + i * 0.08, ease: EASE }, opacity: { duration: 0.2 } }}
              />
            );
            offset += len;
            return seg;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[34px] leading-none font-semibold text-slate-900 tabular-nums">{focus ? focus.n : total}</span>
          <span className="mt-1.5 text-xs font-medium text-slate-500">
            {focus ? focus.label : total === 1 ? "applicant" : "applicants"}
          </span>
        </div>
      </div>

      <ul className="w-full sm:w-56 space-y-0.5" onMouseLeave={() => setActive(null)}>
        {parts.map((p) => {
          const pct = Math.round((p.n / total) * 100);
          return (
            <li key={p.key}>
              <Link
                to={`/company/applicants?status=${p.key}`}
                onMouseEnter={() => setActive(p.key)}
                onFocus={() => setActive(p.key)}
                onBlur={() => setActive(null)}
                className={`flex items-center gap-3 h-9 px-2.5 rounded-lg transition-colors ${
                  active === p.key ? "bg-slate-50" : "hover:bg-slate-50"
                }`}
              >
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color }} />
                <span className="flex-1 text-sm text-slate-600">{p.label}</span>
                <span className="text-sm font-semibold text-slate-900 tabular-nums">{p.n}</span>
                <span className="w-9 text-right text-xs text-slate-400 tabular-nums">{pct}%</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* Concentric progress rings: how far applicants get through the funnel. */
function ConversionRings({ rings }: { rings: { label: string; hint: string; value: number; color: string }[] }) {
  const sw = 9;
  const radii = [58, 45, 32];
  return (
    <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-6">
      <svg viewBox="0 0 136 136" className="w-36 h-36 -rotate-90 flex-shrink-0">
        {rings.map((g, i) => {
          const r = radii[i];
          const c = 2 * Math.PI * r;
          return (
            <g key={g.label}>
              <circle cx="68" cy="68" r={r} fill="none" strokeWidth={sw} stroke={g.color} strokeOpacity={0.16} />
              <motion.circle
                cx="68"
                cy="68"
                r={r}
                fill="none"
                strokeWidth={sw}
                strokeLinecap="round"
                stroke={g.color}
                strokeDasharray={c}
                initial={{ strokeDashoffset: c }}
                animate={{ strokeDashoffset: c * (1 - Math.max(g.value, g.value > 0 ? 2 : 0) / 100) }}
                transition={{ duration: 1.1, delay: 0.2 + i * 0.12, ease: EASE }}
              />
            </g>
          );
        })}
      </svg>
      <ul className="space-y-3 w-full sm:w-auto">
        {rings.map((g) => (
          <li key={g.label} className="flex items-start gap-2.5">
            <span className="mt-1.5 w-2 h-2 rounded-full flex-shrink-0" style={{ background: g.color }} />
            <div className="min-w-0">
              <p className="text-sm text-slate-600">
                {g.label} <span className="ml-1 font-semibold text-slate-900 tabular-nums">{g.value}%</span>
              </p>
              <p className="text-xs text-slate-400">{g.hint}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function Avatar({ name, url }: { name: string; url?: string | null }) {
  if (url) return <img src={url} alt="" className="w-9 h-9 rounded-full object-cover border border-slate-200 flex-shrink-0" />;
  return (
    <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-sm font-semibold text-slate-700 flex-shrink-0">
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

function Stat({ to, label, value, hint }: { to: string; label: string; value: number; hint: string }) {
  return (
    <Link to={to} className={`${card} p-5 hover:border-slate-400 transition-colors group`}>
      <p className="text-sm font-medium text-slate-600">{label}</p>
      <p className="text-3xl font-semibold text-slate-900 tabular-nums mt-1">{value}</p>
      <p className="text-sm text-slate-500 mt-1 flex items-center gap-1">
        {hint}
        <CaretRight size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
      </p>
    </Link>
  );
}

function Panel({ title, action, children }: { title: string; action?: { to: string; label: string }; children: React.ReactNode }) {
  return (
    <section className={card}>
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {action && (
          <Link to={action.to} className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1">
            {action.label} <ArrowRight size={14} />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

const CompanyDashboard = () => {
  const { profile, user } = useAuth();
  const { data: userData } = useUserData(user?.id);
  const { isOnline } = useNetworkStatus();
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [companyLookupFailed, setCompanyLookupFailed] = useState(false);

  const companyName = userData?.company?.name || "Your company";
  const firstName = profile?.full_name?.trim().split(" ")[0] || "there";

  useEffect(() => {
    if (!profile?.id) return;
    db.getCompany(profile.id)
      .then(({ data, error }: any) => {
        if (error || !data) throw error || new Error("Company not found");
        setCompanyLookupFailed(false);
        setCompanyId(data.id);
      })
      .catch((err: unknown) => {
        console.error("Failed to load company:", err);
        setCompanyLookupFailed(true);
      });
  }, [profile?.id]);

  const { jobs, applications, isInitialLoading, error: dashboardError } = useCompanyDashboardData(companyId || undefined);

  const apps: any[] = applications || [];
  const activeJobs = useMemo(() => (jobs as any[]).filter((j) => j.status === "active"), [jobs]);

  const count = (statuses: string[]) => apps.filter((a) => statuses.includes(a.status)).length;
  const newCount = count(["pending"]);
  const interviewCount = count(["interview"]);

  const toReview = useMemo(
    () =>
      apps
        .filter((a) => a.status === "pending")
        .sort((a, b) => +new Date(b.applied_at) - +new Date(a.applied_at))
        .slice(0, 5),
    [apps]
  );

  const perJob = useMemo(() => {
    const m: Record<string, { total: number; fresh: number }> = {};
    for (const a of apps) {
      const id = a.job_id ?? a.job?.id;
      if (!id) continue;
      m[id] ??= { total: 0, fresh: 0 };
      m[id].total++;
      if (a.status === "pending") m[id].fresh++;
    }
    return m;
  }, [apps]);

  const jobRows = useMemo(
    () => [...activeJobs].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at)).slice(0, 6),
    [activeJobs]
  );

  if (!companyLookupFailed && (isInitialLoading || !companyId)) {
    return (
      <div className="min-h-screen bg-slate-50 pb-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <DashboardSkeleton />
        </div>
      </div>
    );
  }

  if (dashboardError || companyLookupFailed) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className={`${card} p-8 text-center max-w-md`}>
          <WifiX size={32} className="text-slate-500 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-slate-900 mb-1">{!isOnline ? "You're offline" : "Couldn't load your dashboard"}</h3>
          <p className="text-sm text-slate-600 mb-5">
            {!isOnline ? "Check your internet connection and try again." : "Something went wrong. Please try again."}
          </p>
          <button
            onClick={() => window.location.reload()}
            disabled={!isOnline}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 disabled:opacity-50"
          >
            <ArrowClockwise size={16} /> Try again
          </button>
        </div>
      </div>
    );
  }

  const total = apps.length;

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="w-12 h-12 rounded-xl object-contain bg-white border border-slate-300 p-1" />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-white border border-slate-300 flex items-center justify-center text-lg font-semibold text-slate-700">
                {companyName.charAt(0)}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold text-slate-900 truncate">
                {greeting()}, {firstName}
              </h1>
              <p className="text-sm text-slate-600 truncate">
                Your space at <span className="font-semibold text-slate-900">{companyName}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 self-stretch sm:self-auto">
            <Link
              to="/company/matches"
              className="group inline-flex items-center justify-center gap-2 h-10 pl-3 pr-4 rounded-lg bg-primary text-white text-sm font-semibold shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_6px_16px_-6px_rgb(37_99_235/0.6)] hover:bg-primary/90 transition-colors"
            >
              <span className="w-6 h-6 rounded-md bg-white/15 flex items-center justify-center">
                <Sparkle size={14} weight="fill" className="group-hover:rotate-45 transition-transform duration-300" />
              </span>
              Find matching talents
            </Link>
            <Link
              to="/company/jobs/create"
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-white text-slate-900 text-sm font-semibold border border-slate-300 hover:border-slate-400 hover:bg-slate-50"
            >
              <Plus size={16} weight="bold" /> Post a job
            </Link>
          </div>
        </header>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Stat to="/company/jobs" label="Active jobs" value={activeJobs.length} hint="Open positions" />
          <Stat to="/company/applicants" label="Applicants" value={total} hint="All time" />
          <Stat to="/company/applicants?status=pending" label="New to review" value={newCount} hint="Waiting for you" />
          <Stat to="/company/applicants?status=interview" label="Interviews" value={interviewCount} hint="In progress" />
        </div>

        {activeJobs.length === 0 && total === 0 ? (
          <div className={`${card} px-6 py-14 text-center`}>
            <Briefcase size={32} className="text-slate-400 mx-auto mb-3" />
            <h2 className="text-lg font-semibold text-slate-900">Post your first job</h2>
            <p className="text-sm text-slate-600 mt-1 mb-5 max-w-sm mx-auto">
              Once a job is live, applicants and matching talents will show up here.
            </p>
            <Link
              to="/company/jobs/create"
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90"
            >
              <Plus size={16} weight="bold" /> Post a job
            </Link>
          </div>
        ) : (
          <>
          {/* Hiring pipeline: donut + legend + conversion gauges */}
          <Panel title="Hiring pipeline" action={{ to: "/company/analytics", label: "Analytics" }}>
            {total === 0 ? (
              <p className="px-5 py-10 text-sm text-slate-600 text-center">No applications yet. Your pipeline chart will appear here.</p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
                <div className="p-6">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400 mb-5">Where applicants are</p>
                  <PipelineChart
                    parts={PIPELINE.map((s) => ({ key: s.key, label: s.label, n: count(s.statuses), color: s.color }))}
                    total={total}
                  />
                </div>
                <div className="p-6">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400 mb-5">How far they get</p>
                  <ConversionRings
                    rings={[
                      {
                        label: "Reviewed",
                        hint: "Applicants you've looked at",
                        value: Math.round(((total - newCount) / total) * 100),
                        color: "#93C5FD",
                      },
                      {
                        label: "Interviewing",
                        hint: "At interview or beyond",
                        value: Math.round((count(["interview", "offer", "accepted"]) / total) * 100),
                        color: "#3B82F6",
                      },
                      {
                        label: "Offers",
                        hint: "Offered or hired",
                        value: Math.round((count(["offer", "accepted"]) / total) * 100),
                        color: "#34D399",
                      },
                    ]}
                  />
                </div>
              </div>
            )}
          </Panel>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
            <div className="space-y-6 min-w-0">
              {/* To review */}
              <Panel title="New applicants to review" action={newCount > 0 ? { to: "/company/applicants?status=pending", label: `All ${newCount}` } : undefined}>
                {toReview.length > 0 ? (
                  <ul className="divide-y divide-slate-200">
                    {toReview.map((a) => {
                      const name = a.talent?.profile?.full_name || "Unnamed talent";
                      return (
                        <li key={a.id}>
                          <Link to={`/company/applicants/${a.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                            <Avatar name={name} url={a.talent?.profile?.avatar_url} />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-slate-900 truncate">{name}</p>
                              <p className="text-sm text-slate-600 truncate">{a.talent?.title || "No title"}</p>
                            </div>
                            <div className="hidden sm:block text-right min-w-0 max-w-[45%]">
                              <p className="text-sm text-slate-800 truncate">{a.job?.title}</p>
                              <p className="text-sm text-slate-500">{timeAgo(a.applied_at)}</p>
                            </div>
                            <CaretRight size={16} className="text-slate-400 flex-shrink-0" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="px-5 py-8 text-sm text-slate-600 text-center">You're all caught up. No new applicants waiting.</p>
                )}
              </Panel>

              {/* Active jobs */}
              <Panel title="Your active jobs" action={{ to: "/company/jobs", label: "Manage jobs" }}>
                {jobRows.length > 0 ? (
                  <ul className="divide-y divide-slate-200">
                    {jobRows.map((job) => {
                      const stats = perJob[job.id] || { total: 0, fresh: 0 };
                      const meta = [pretty(job.employment_type), workplace(job.remote_allowed), job.location].filter(Boolean).join(" · ");
                      return (
                        <li key={job.id}>
                          <Link to={`/company/jobs/${job.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50">
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-slate-900 truncate">{job.title}</p>
                              <p className="text-sm text-slate-600 truncate">
                                {meta}
                                {meta && " · "}Posted {timeAgo(job.created_at)}
                              </p>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <p className="text-sm font-semibold text-slate-900 tabular-nums">
                                {stats.total} {stats.total === 1 ? "applicant" : "applicants"}
                              </p>
                              {stats.fresh > 0 && <p className="text-sm text-primary">{stats.fresh} new</p>}
                            </div>
                            <CaretRight size={16} className="text-slate-400 flex-shrink-0" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="px-5 py-8 text-sm text-slate-600 text-center">
                    No active jobs.{" "}
                    <Link to="/company/jobs/create" className="text-primary font-medium hover:underline">
                      Post one
                    </Link>
                  </p>
                )}
              </Panel>
            </div>

            {/* Sidebar */}
            <aside className="space-y-6">
              {/* Matching call-to-action: the feature companies come for */}
              <Link
                to="/company/matches"
                className="relative block overflow-hidden rounded-xl bg-blue-600 bg-[radial-gradient(80%_70%_at_100%_0%,rgb(255_255_255/0.16),transparent_70%)] text-white p-5 hover:bg-blue-700 transition-colors group"
              >
                <div className="relative w-12 h-12">
                  <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center">
                    <UsersThree size={24} weight="duotone" />
                  </div>
                  <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-white text-blue-600 flex items-center justify-center shadow-sm">
                    <Sparkle size={13} weight="fill" className="group-hover:rotate-45 transition-transform duration-300" />
                  </span>
                </div>
                <p className="mt-4 text-base font-semibold">Find matching talents</p>
                <p className="mt-1 text-sm text-blue-100">See talents ranked by how well they fit your open jobs.</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold">
                  Show matches <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                </span>
              </Link>

              <section className={card}>
                <h2 className="px-5 py-4 border-b border-slate-200 text-base font-semibold text-slate-900">Shortcuts</h2>
                <ul className="p-2">
                  {[
                    { to: "/company/analytics", label: "See analytics", icon: ChartBar },
                    { to: "/company-profile", label: "Company profile", icon: Buildings },
                  ].map((l) => (
                    <li key={l.to}>
                      <Link to={l.to} className="flex items-center gap-3 h-10 px-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900">
                        <l.icon size={18} className="text-slate-500" />
                        <span className="flex-1">{l.label}</span>
                        <CaretRight size={14} className="text-slate-400" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </aside>
          </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CompanyDashboard;
