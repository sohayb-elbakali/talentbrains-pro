import {
  Briefcase,
  Check,
  WifiX,
  ArrowClockwise,
  ArrowRight,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { useAuth, useUserData } from "../../hooks/useAuth";
import { useNetworkStatus } from "../../hooks/useNetworkResilience";
import { useTalentDashboardData } from "../../hooks/useDashboardData";
import JobList from "../jobs/JobList";
import { JobCard } from "../jobs/JobCard";
import { DashboardSkeleton } from "../ui/Skeleton";

// Application status: a small dot + plain label, same pattern as company jobs.
const APP_STATUS: Record<string, { label: string; dot: string }> = {
  pending: { label: "Pending", dot: "bg-slate-400" },
  reviewed: { label: "Reviewed", dot: "bg-primary" },
  interview: { label: "Interview", dot: "bg-primary" },
  offer: { label: "Offer", dot: "bg-status-positive" },
  accepted: { label: "Accepted", dot: "bg-status-positive" },
  rejected: { label: "Not selected", dot: "bg-status-critical" },
  withdrawn: { label: "Withdrawn", dot: "bg-slate-300" },
};

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function formatDate(value?: string) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

// Profile strength from real fields instead of a hardcoded number.
function profileChecklist(profile: any, talent: any) {
  return [
    { label: "Profile photo", done: !!profile?.avatar_url },
    { label: "Professional title", done: !!talent?.title },
    { label: "Short bio", done: !!talent?.bio && talent.bio.trim().length >= 30 },
    { label: "Location", done: !!talent?.location },
    { label: "Years of experience", done: (talent?.years_of_experience ?? 0) > 0 },
    { label: "Resume", done: !!talent?.resume_url },
    {
      label: "A portfolio, GitHub or LinkedIn link",
      done: !!(talent?.portfolio_url || talent?.github_url || talent?.linkedin_url),
    },
  ];
}

export default function TalentDashboard() {
  const { user } = useAuth();
  const { data: userData, isLoading: userLoading } = useUserData(user?.id);
  const { isOnline } = useNetworkStatus();

  const talent = userData?.talent;
  const profile = userData?.profile;

  const {
    applications,
    matches,
    analytics,
    jobs: allJobs,
    isInitialLoading,
    error: dashboardError,
  } = useTalentDashboardData(user?.id, talent?.id);

  if (userLoading || isInitialLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <DashboardSkeleton />
        </div>
      </div>
    );
  }

  if (dashboardError) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8">
        <div className="bg-white rounded-xl border border-slate-300 p-8 text-center max-w-sm">
          <WifiX size={28} className="mx-auto mb-3 text-slate-500" />
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            {!isOnline ? "You're offline" : "Couldn't load your dashboard"}
          </h3>
          <p className="text-slate-600 text-sm mb-5">
            {!isOnline
              ? "Check your internet connection and try again."
              : "Something went wrong on our side. Please try again."}
          </p>
          <button
            onClick={() => window.location.reload()}
            disabled={!isOnline}
            className="inline-flex items-center gap-2 h-9 px-4 bg-primary hover:bg-primary/90 disabled:opacity-50 text-white rounded-lg font-medium text-sm transition-colors"
          >
            <ArrowClockwise size={16} />
            Try again
          </button>
        </div>
      </div>
    );
  }

  const topMatches = (matches || [])
    .map((m: any) => ({
      id: m.id || `match-${m.job_id}`,
      matchScore: m.match_score || m.matchScore || 0,
      job: m.job || {
        id: m.job_id,
        title: m.job_title || "Position",
        location: m.location,
        companies: { name: m.company || "Company" },
      },
    }))
    .sort((a: any, b: any) => b.matchScore - a.matchScore)
    .slice(0, 3);

  const checklist = profileChecklist(profile, talent);
  const doneCount = checklist.filter((c) => c.done).length;
  const strength = Math.round((doneCount / checklist.length) * 100);
  const missing = checklist.filter((c) => !c.done);

  const firstName = profile?.full_name?.split(" ")[0] || "there";
  const recentApps = (applications || []).slice(0, 4);

  const stats = [
    { label: "Profile views", value: analytics?.profileViews ?? 0 },
    { label: "Applications", value: analytics?.applications || applications?.length || 0 },
    { label: "Job matches", value: analytics?.matches || matches?.length || 0 },
    { label: "Profile strength", value: `${strength}%` },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4 min-w-0">
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt=""
                className="w-12 h-12 rounded-full object-cover border border-slate-300 flex-shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-semibold flex-shrink-0">
                {profile?.full_name?.charAt(0) || "?"}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold text-slate-900 truncate">
                {greeting()}, {firstName}
              </h1>
              <p className="text-sm text-slate-600 truncate">
                {talent?.title || "Here's what's happening with your job search."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/talent-profile"
              className="inline-flex items-center h-9 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Edit profile
            </Link>
            <Link
              to="/talent/jobs"
              className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              <MagnifyingGlass size={16} />
              Browse jobs
            </Link>
          </div>
        </header>

        {/* Stats: one divided panel instead of four separate tiles */}
        <dl className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-300 rounded-xl mb-8 overflow-hidden">
          {stats.map((s, i) => (
            <div
              key={s.label}
              // 2x2 on small screens, 1x4 on large: draw only the inner dividers
              className={`px-5 py-4 border-slate-200 ${i % 2 === 0 ? "border-r" : ""} ${
                i === 1 ? "lg:border-r" : ""
              } ${i < 2 ? "border-b lg:border-b-0" : ""}`}
            >
              <dt className="text-sm text-slate-600">{s.label}</dt>
              <dd className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-8 items-start">
          {/* Main column */}
          <div className="space-y-10 min-w-0">
            <section>
              <div className="flex items-end justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Top matches</h2>
                  <p className="text-sm text-slate-600">Jobs that fit your skills and experience best</p>
                </div>
                <Link
                  to="/talent/matches"
                  className="text-sm font-medium text-primary hover:text-primary/80 whitespace-nowrap"
                >
                  All matches
                </Link>
              </div>

              {topMatches.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {topMatches.map((match: any) => (
                    <div key={match.id} className="h-full">
                      <JobCard job={match.job} matchScore={match.matchScore} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 px-6 text-center bg-white rounded-xl border border-dashed border-slate-400">
                  <p className="text-sm font-medium text-slate-900">No matches yet</p>
                  <p className="text-sm text-slate-600 mt-1 mb-4">
                    A complete profile helps us find jobs that fit you.
                  </p>
                  <Link
                    to="/talent-profile"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80"
                  >
                    Complete your profile <ArrowRight size={14} />
                  </Link>
                </div>
              )}
            </section>

            <section>
              <div className="flex items-end justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">New opportunities</h2>
                  <p className="text-sm text-slate-600">Recently posted roles</p>
                </div>
                <Link
                  to="/talent/jobs"
                  className="text-sm font-medium text-primary hover:text-primary/80 whitespace-nowrap"
                >
                  See all
                </Link>
              </div>
              <JobList jobs={allJobs || []} />
            </section>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            {profile && (
              <div className="bg-white rounded-xl border border-slate-300 p-5">
                <div className="flex items-baseline justify-between mb-3">
                  <h3 className="text-sm font-semibold text-slate-900">Profile strength</h3>
                  <span className="text-sm font-semibold text-slate-900 tabular-nums">{strength}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ${
                      strength === 100 ? "bg-status-positive" : "bg-primary"
                    }`}
                    style={{ width: `${strength}%` }}
                  />
                </div>

                {missing.length > 0 ? (
                  <>
                    <p className="text-sm text-slate-600 mt-4 mb-2">Add these to get better matches:</p>
                    <ul className="space-y-1.5">
                      {missing.slice(0, 4).map((item) => (
                        <li key={item.label} className="flex items-center gap-2 text-sm text-slate-700">
                          <span className="w-3.5 h-3.5 rounded-full border border-slate-300 flex-shrink-0" />
                          {item.label}
                        </li>
                      ))}
                    </ul>
                    <Link
                      to="/talent-profile"
                      className="mt-4 inline-flex w-full items-center justify-center h-9 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      Complete profile
                    </Link>
                  </>
                ) : (
                  <p className="flex items-center gap-2 text-sm text-slate-600 mt-4">
                    <Check size={16} weight="bold" className="text-status-positive" />
                    Your profile is complete.
                  </p>
                )}
              </div>
            )}

            <div className="bg-white rounded-xl border border-slate-300">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900">Recent applications</h3>
                <Link
                  to="/talent/applications"
                  className="text-sm font-medium text-primary hover:text-primary/80"
                >
                  View all
                </Link>
              </div>

              {recentApps.length > 0 ? (
                <ul className="divide-y divide-slate-100">
                  {recentApps.map((app: any) => {
                    const status = APP_STATUS[app.status] ?? { label: app.status, dot: "bg-slate-300" };
                    const company = app.job?.companies?.name;
                    return (
                      <li key={app.id}>
                        <Link
                          to={`/jobs/${app.job?.id}`}
                          className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors"
                        >
                          <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-xs font-semibold text-slate-600 flex-shrink-0">
                            {company?.charAt(0) || <Briefcase size={16} />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">
                              {app.job?.title || "Position"}
                            </p>
                            <p className="text-xs text-slate-600 truncate">
                              {[company, formatDate(app.applied_at || app.appliedAt)]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
                            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                            {status.label}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="px-5 py-8 text-center">
                  <p className="text-sm text-slate-600">You haven't applied to any jobs yet.</p>
                  <Link
                    to="/talent/jobs"
                    className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80"
                  >
                    Find your first job <ArrowRight size={14} />
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
