import {
  ArrowClockwise,
  ArrowRight,
  Briefcase,
  CaretRight,
  ChartBar,
  Buildings,
  MagnifyingGlass,
  Plus,
  WifiX,
} from "@phosphor-icons/react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, useUserData } from "../../hooks/useAuth";
import { useNetworkStatus } from "../../hooks/useNetworkResilience";
import { useCompanyDashboardData } from "../../hooks/useDashboardData";
import { db } from "../../lib/supabase/index";
import { pretty, timeAgo, workplace } from "../../lib/jobFormat";
import { DashboardSkeleton } from "../ui/Skeleton";

const card = "bg-white rounded-xl border border-slate-300 shadow-sm";

const PIPELINE = [
  { key: "pending", label: "New", statuses: ["pending"], bar: "bg-slate-400" },
  { key: "reviewed", label: "Reviewed", statuses: ["reviewed"], bar: "bg-blue-300" },
  { key: "interview", label: "Interview", statuses: ["interview"], bar: "bg-blue-600" },
  { key: "offer", label: "Offer / Hired", statuses: ["offer", "accepted"], bar: "bg-emerald-500" },
  { key: "rejected", label: "Rejected", statuses: ["rejected"], bar: "bg-red-400" },
];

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
              <p className="text-sm text-slate-600">{greeting()}</p>
              <h1 className="text-2xl font-semibold text-slate-900 truncate">{companyName}</h1>
            </div>
          </div>
          <Link
            to="/company/jobs/create"
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 self-start sm:self-auto"
          >
            <Plus size={16} weight="bold" /> Post a job
          </Link>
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
              <Panel title="Hiring pipeline" action={{ to: "/company/analytics", label: "Analytics" }}>
                <div className="p-5 space-y-3">
                  {PIPELINE.map((s) => {
                    const n = count(s.statuses);
                    const pct = total ? Math.round((n / total) * 100) : 0;
                    return (
                      <Link key={s.key} to={`/company/applicants?status=${s.key}`} className="block group">
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span className="text-slate-700 group-hover:text-slate-900">{s.label}</span>
                          <span className="font-semibold text-slate-900 tabular-nums">{n}</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className={`h-full rounded-full ${s.bar}`} style={{ width: `${pct}%` }} />
                        </div>
                      </Link>
                    );
                  })}
                  {total === 0 && <p className="text-sm text-slate-500 pt-1">No applications yet.</p>}
                </div>
              </Panel>

              <section className={card}>
                <h2 className="px-5 py-4 border-b border-slate-200 text-base font-semibold text-slate-900">Shortcuts</h2>
                <ul className="p-2">
                  {[
                    { to: "/company/matches", label: "Find matching talents", icon: MagnifyingGlass },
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
        )}
      </div>
    </div>
  );
};

export default CompanyDashboard;
