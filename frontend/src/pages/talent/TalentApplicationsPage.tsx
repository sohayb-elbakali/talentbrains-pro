import { Briefcase, MapPin, X, XCircle, ArrowUpRight, Layers } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { db } from "../../lib/supabase/index";
import { useRealtimeQuery } from "../../hooks/useRealtimeQuery";
import { notify } from "../../utils/notify";
import { CardSkeleton } from "../../components/ui/SkeletonLoader";
import { useFilterStore } from "../../stores/filterStore";
import ConfirmationModal from "../../components/ui/ConfirmationModal";
import { SearchField, SelectFilter, SortSelect } from "../../components/ui/FilterControls";

type Status = "pending" | "reviewed" | "interview" | "offer" | "accepted" | "rejected" | "withdrawn";

interface Application {
  id: string;
  status: Status;
  applied_at: string;
  job: {
    id: string;
    title: string;
    location?: string;
    salary_min?: number;
    salary_max?: number;
    companies: {
      name: string;
      avatar_url?: string;
    };
  };
}

/**
 * The pipeline. Each stage has one color used in three places: the
 * distribution bar, the tab dot, and the row's status. Blue deepens as an
 * application progresses; green is reserved for offers; red for "no".
 */
const STAGES: {
  key: string;
  label: string;
  statuses: Status[];
  color: string;
}[] = [
  { key: "pending", label: "Applied", statuses: ["pending"], color: "bg-slate-400" },
  { key: "reviewed", label: "Reviewed", statuses: ["reviewed"], color: "bg-blue-300" },
  { key: "interview", label: "Interview", statuses: ["interview"], color: "bg-blue-600" },
  { key: "offers", label: "Offers", statuses: ["offer", "accepted"], color: "bg-emerald-500" },
  { key: "rejected", label: "Not selected", statuses: ["rejected"], color: "bg-red-400" },
  { key: "withdrawn", label: "Withdrawn", statuses: ["withdrawn"], color: "bg-slate-200" },
];

const STATUS_LABEL: Record<Status, string> = {
  pending: "Applied",
  reviewed: "Reviewed",
  interview: "Interview",
  offer: "Offer received",
  accepted: "Accepted",
  rejected: "Not selected",
  withdrawn: "Withdrawn",
};

const stageOf = (status: Status) => STAGES.find((s) => s.statuses.includes(status)) ?? STAGES[0];

const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && [...a].sort().join() === [...b].sort().join();

const compact = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));

function formatDate(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

const TalentApplicationsPage = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const { applicationFilters, setApplicationFilters, resetApplicationFilters } = useFilterStore();

  const { data: talentData } = useRealtimeQuery({
    queryKey: ["talent", profile?.id],
    queryFn: async () => {
      if (!profile?.id) return null;
      const { data } = await db.getTalent(profile.id);
      return data;
    },
    enabled: !!profile?.id,
    staleTime: 10 * 60 * 1000,
    table: "talents",
    filter: `profile_id=eq.${profile?.id}`,
  });

  const { data: applications = [], isLoading: loading, error } = useRealtimeQuery({
    queryKey: ["applications-v2", talentData?.id],
    queryFn: async () => {
      if (!talentData?.id) return [];
      const { data, error } = await db.getApplications({ talent_id: talentData.id });
      if (error) throw error;
      return data || [];
    },
    enabled: !!talentData?.id,
    staleTime: 3 * 60 * 1000,
    table: "applications",
    filter: `talent_id=eq.${talentData?.id}`,
  });

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const stage of STAGES) {
      c[stage.key] = applications.filter((a: Application) => stage.statuses.includes(a.status)).length;
    }
    return c;
  }, [applications]);

  const filteredApplications = useMemo(() => {
    let filtered = [...applications];

    if (applicationFilters.search) {
      const search = applicationFilters.search.toLowerCase();
      filtered = filtered.filter(
        (app: Application) =>
          app.job?.title?.toLowerCase().includes(search) ||
          app.job?.companies?.name?.toLowerCase().includes(search)
      );
    }

    if (applicationFilters.status.length > 0) {
      filtered = filtered.filter((app: Application) => applicationFilters.status.includes(app.status));
    }

    const order = STAGES.flatMap((s) => s.statuses);
    filtered.sort((a: Application, b: Application) => {
      switch (applicationFilters.sortBy) {
        case "oldest":
          return new Date(a.applied_at).getTime() - new Date(b.applied_at).getTime();
        case "status":
          return order.indexOf(b.status) - order.indexOf(a.status);
        case "recent":
        default:
          return new Date(b.applied_at).getTime() - new Date(a.applied_at).getTime();
      }
    });

    return filtered;
  }, [applications, applicationFilters]);

  const [withdrawTarget, setWithdrawTarget] = useState<Application | null>(null);

  const handleWithdraw = async (applicationId: string) => {
    setWithdrawingId(applicationId);
    try {
      const { error } = await db.updateApplication(applicationId, { status: "withdrawn" });
      if (error) throw error;
      notify.showSuccess("Application withdrawn");
    } catch (err: any) {
      notify.showError(err.message || "Failed to withdraw application");
    } finally {
      setWithdrawingId(null);
    }
  };

  const total = applications.length;
  const inProgress = counts.reviewed + counts.interview;
  const activeTab =
    applicationFilters.status.length === 0
      ? "all"
      : STAGES.find((s) => sameSet(s.statuses, applicationFilters.status))?.key ?? "custom";
  const hasFilters = applicationFilters.search !== "" || applicationFilters.status.length > 0;

  const tabs = [{ key: "all", label: "All", statuses: [] as Status[], color: "" }, ...STAGES];

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <header className="mb-6">
          <h1 className="text-2xl font-semibold text-slate-900">Applications</h1>
          <p className="text-sm text-slate-600 mt-1">
            {total} {total === 1 ? "application" : "applications"}
            {inProgress > 0 && ` · ${inProgress} in progress`}
            {counts.offers > 0 && ` · ${counts.offers} ${counts.offers === 1 ? "offer" : "offers"}`}
          </p>
        </header>

        {/* Pipeline: distribution bar. Each segment is clickable. */}
        {total > 0 && (
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100 mb-6 gap-0.5">
            {STAGES.filter((s) => counts[s.key] > 0).map((s) => (
              <button
                key={s.key}
                type="button"
                title={`${s.label}: ${counts[s.key]}`}
                aria-label={`Show ${s.label.toLowerCase()} (${counts[s.key]})`}
                onClick={() => setApplicationFilters({ status: s.statuses })}
                className={`${s.color} h-full transition-opacity hover:opacity-80 ${
                  activeTab !== "all" && activeTab !== s.key ? "opacity-30" : ""
                }`}
                style={{ width: `${(counts[s.key] / total) * 100}%` }}
              />
            ))}
          </div>
        )}

        {/* Toolbar: search + stage + sort */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-4 p-3 bg-white border border-slate-300 rounded-xl">
          <SearchField
            value={applicationFilters.search}
            onChange={(v) => setApplicationFilters({ search: v })}
            placeholder="Search title or company"
            className="flex-1 min-w-0"
          />

          <div className="flex items-center gap-2">
            <SelectFilter
              ariaLabel="Filter by stage"
              value={activeTab}
              icon={<Layers className="h-4 w-4" />}
              onChange={(key) =>
                setApplicationFilters({ status: tabs.find((t) => t.key === key)?.statuses ?? [] })
              }
              segments={tabs
                .filter((t) => t.key === "all" || counts[t.key] > 0 || activeTab === t.key)
                .map((t) => ({
                  value: t.key,
                  label: t.key === "all" ? "All stages" : t.label,
                  count: t.key === "all" ? total : counts[t.key],
                  dot: t.color || undefined,
                }))}
            />
            <SortSelect
              ariaLabel="Sort applications"
              value={applicationFilters.sortBy}
              onChange={(v) => setApplicationFilters({ sortBy: v })}
              options={[
                { value: "recent", label: "Newest first" },
                { value: "oldest", label: "Oldest first" },
                { value: "status", label: "Furthest along" },
              ]}
            />
          </div>
        </div>

        {/* Results */}
        {loading ? (
          <CardSkeleton count={4} />
        ) : error ? (
          <div className="bg-white rounded-xl border border-slate-300 p-10 text-center">
            <XCircle className="h-8 w-8 text-red-500 mx-auto mb-3" />
            <p className="text-sm text-slate-700">{(error as any)?.message || "Something went wrong."}</p>
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-slate-400 p-10 text-center">
            <Briefcase className="h-6 w-6 text-slate-500 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-900">
              {hasFilters ? "No applications match these filters" : "No applications yet"}
            </p>
            <p className="text-sm text-slate-600 mt-1 mb-4">
              {hasFilters ? "Try another stage or search term." : "Jobs you apply to will show up here."}
            </p>
            {hasFilters ? (
              <button
                onClick={resetApplicationFilters}
                className="inline-flex items-center h-9 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear filters
              </button>
            ) : (
              <Link
                to="/talent/jobs"
                className="inline-flex items-center h-9 px-4 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary/90"
              >
                Browse jobs
              </Link>
            )}
          </div>
        ) : (
          <ul className="bg-white rounded-xl border border-slate-300 divide-y divide-slate-100 overflow-hidden">
            {filteredApplications.map((app: Application) => {
              const stage = stageOf(app.status);
              const canWithdraw = ["pending", "reviewed", "interview", "offer"].includes(app.status);
              const salary =
                app.job.salary_min && app.job.salary_max
                  ? `$${compact(app.job.salary_min)} – ${compact(app.job.salary_max)}`
                  : null;

              return (
                <li
                  key={app.id}
                  className="group flex items-center gap-4 px-4 sm:px-5 py-4 hover:bg-slate-50/70 transition-colors"
                >
                  <Link to={`/jobs/${app.job.id}`} className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-lg border border-slate-300 bg-white flex items-center justify-center overflow-hidden flex-shrink-0">
                      {app.job.companies?.avatar_url ? (
                        <img
                          src={app.job.companies.avatar_url}
                          alt=""
                          className="w-full h-full object-contain p-1.5"
                        />
                      ) : (
                        <span className="text-sm font-semibold text-slate-600">
                          {app.job.companies?.name?.charAt(0) || "?"}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-primary transition-colors">
                        {app.job.title}
                      </p>
                      <p className="text-sm text-slate-600 truncate flex items-center gap-1.5">
                        <span className="truncate">{app.job.companies?.name}</span>
                        {app.job.location && (
                          <>
                            <span aria-hidden className="text-slate-300">·</span>
                            <MapPin className="h-3 w-3 flex-shrink-0" />
                            <span className="truncate">{app.job.location}</span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="hidden md:block w-28 text-sm text-slate-700 tabular-nums">
                      {salary ?? <span className="text-slate-500">—</span>}
                    </div>
                    <div className="hidden sm:block w-20 text-sm text-slate-600 tabular-nums">
                      {formatDate(app.applied_at)}
                    </div>
                    <div className="w-32 flex-shrink-0">
                      <span className="inline-flex items-center gap-1.5 text-sm text-slate-700">
                        <span className={`w-2 h-2 rounded-full ${stage.color}`} />
                        {STATUS_LABEL[app.status]}
                      </span>
                    </div>
                  </Link>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate(`/jobs/${app.job.id}`)}
                      aria-label="Open job"
                      title="Open job"
                      className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                    {canWithdraw ? (
                      <button
                        type="button"
                        onClick={() => setWithdrawTarget(app)}
                        disabled={withdrawingId === app.id}
                        aria-label="Withdraw application"
                        title="Withdraw application"
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-red-500 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                      >
                        {withdrawingId === app.id ? (
                          <span className="h-4 w-4 rounded-full border-2 border-red-200 border-t-red-500 animate-spin" />
                        ) : (
                          <X className="h-4 w-4" />
                        )}
                      </button>
                    ) : (
                      <span className="w-8 h-8" aria-hidden />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ConfirmationModal
        isOpen={!!withdrawTarget}
        onClose={() => setWithdrawTarget(null)}
        onConfirm={() => withdrawTarget && handleWithdraw(withdrawTarget.id)}
        type="danger"
        title="Withdraw application?"
        message={
          <>
            Your application for{" "}
            <span className="font-medium text-slate-900">{withdrawTarget?.job.title}</span>
            {withdrawTarget?.job.companies?.name && <> at {withdrawTarget.job.companies.name}</>} will be
            withdrawn and the company will no longer review it. This can't be undone.
          </>
        }
        confirmText="Withdraw"
        cancelText="Keep application"
      />
    </div>
  );
};

export default TalentApplicationsPage;
