import { Briefcase, CaretRight, MapPin, Users, WarningCircle, X } from "@phosphor-icons/react";
import { useEffect, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../hooks/useAuth";
import { db } from "../../lib/supabase/index";
import { useFilterStore } from "../../stores/filterStore";
import { SearchField, SortSelect } from "../../components/ui/FilterControls";
import { timeAgo } from "../../lib/jobFormat";

type Status = "pending" | "reviewed" | "interview" | "offer" | "accepted" | "rejected" | "withdrawn";

interface Application {
  id: string;
  status: Status;
  applied_at: string;
  job: { id: string; title: string };
  talent: {
    id: string;
    profile_id: string;
    title: string;
    bio: string;
    experience_level: string;
    location: string;
    availability_status: string;
    profile: { id: string; email: string; full_name: string; avatar_url: string | null };
  };
}

/** Hiring pipeline, left to right. Each stage is also a filter. */
const STAGES: { key: string; label: string; statuses: Status[]; dot: string }[] = [
  { key: "pending", label: "New", statuses: ["pending"], dot: "bg-slate-400" },
  { key: "reviewed", label: "Reviewed", statuses: ["reviewed"], dot: "bg-blue-300" },
  { key: "interview", label: "Interview", statuses: ["interview"], dot: "bg-blue-600" },
  { key: "offer", label: "Offer / Hired", statuses: ["offer", "accepted"], dot: "bg-emerald-500" },
  { key: "rejected", label: "Rejected", statuses: ["rejected"], dot: "bg-red-400" },
];

const STATUS_LABEL: Record<Status, { label: string; dot: string }> = {
  pending: { label: "New", dot: "bg-slate-400" },
  reviewed: { label: "Reviewed", dot: "bg-blue-300" },
  interview: { label: "Interview", dot: "bg-blue-600" },
  offer: { label: "Offer sent", dot: "bg-emerald-500" },
  accepted: { label: "Hired", dot: "bg-emerald-500" },
  rejected: { label: "Rejected", dot: "bg-red-400" },
  withdrawn: { label: "Withdrawn", dot: "bg-slate-300" },
};

const initials = (name?: string) =>
  (name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

function Avatar({ name, url }: { name?: string; url?: string | null }) {
  if (url) return <img src={url} alt="" className="w-10 h-10 rounded-full object-cover border border-slate-200 flex-shrink-0" />;
  return (
    <span className="w-10 h-10 rounded-full bg-blue-50 text-primary text-sm font-semibold flex items-center justify-center flex-shrink-0 border border-blue-100">
      {initials(name)}
    </span>
  );
}

const CompanyApplicantsPage = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { applicationFilters, setApplicationFilters, resetApplicationFilters } = useFilterStore();
  const jobId = searchParams.get("job");
  const stageParam = searchParams.get("status");

  // Links like /company/applicants?status=pending open on that stage.
  useEffect(() => {
    const stage = STAGES.find((s) => s.key === stageParam);
    if (stage) setApplicationFilters({ status: stage.statuses });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageParam]);

  const { data: applications = [], isLoading, error } = useQuery<Application[]>({
    queryKey: ["company-applicants", profile?.id, jobId],
    queryFn: async () => {
      if (!profile?.id) return [];
      const { data: companyData, error: companyError } = await db.getCompany(profile.id);
      if (companyError || !companyData) {
        throw new Error("Company profile not found. Please complete your company profile first.");
      }
      const filters: any = { company_id: companyData.id };
      if (jobId) filters.job_id = jobId;
      const { data, error } = await db.getApplications(filters);
      if (error) throw error;
      return data || [];
    },
    enabled: !!profile?.id,
    staleTime: 30 * 60 * 1000,
    gcTime: 2 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  const selectedKey = applicationFilters.status.join(",");
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const s of STAGES) c[s.key] = applications.filter((a) => s.statuses.includes(a.status)).length;
    return c;
  }, [applications]);

  const visible = useMemo(() => {
    const q = applicationFilters.search.trim().toLowerCase();
    const list = applications.filter((app) => {
      if (applicationFilters.status.length && !applicationFilters.status.includes(app.status)) return false;
      if (!q) return true;
      return (
        app.talent?.profile?.full_name?.toLowerCase().includes(q) ||
        app.talent?.title?.toLowerCase().includes(q) ||
        app.job?.title?.toLowerCase().includes(q)
      );
    });
    return list.sort((a, b) => {
      if (applicationFilters.sortBy === "oldest") return +new Date(a.applied_at) - +new Date(b.applied_at);
      if (applicationFilters.sortBy === "status") return a.status.localeCompare(b.status);
      return +new Date(b.applied_at) - +new Date(a.applied_at);
    });
  }, [applications, applicationFilters]);

  const jobTitle = jobId ? applications[0]?.job?.title : undefined;
  const hasFilters = !!applicationFilters.search || applicationFilters.status.length > 0;

  const clearJob = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("job");
    setSearchParams(next);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Applicants</h1>
            <p className="text-sm text-slate-600 mt-1">
              {applications.length === 1 ? "1 person has" : `${applications.length} people have`} applied
              {jobId ? " to this job" : " to your jobs"}.
            </p>
          </div>
          {jobId && (
            <div className="inline-flex items-center gap-2 h-9 pl-3 pr-1 rounded-lg border border-blue-200 bg-blue-50 text-sm text-slate-800">
              <Briefcase size={16} className="text-primary" />
              <span className="max-w-[16rem] truncate">
                Job: <Link to={`/company/jobs/${jobId}`} className="font-medium hover:underline">{jobTitle || "Selected job"}</Link>
              </span>
              <button
                onClick={clearJob}
                aria-label="Show applicants for all jobs"
                title="Show all jobs"
                className="w-7 h-7 flex items-center justify-center rounded-md text-slate-600 hover:bg-blue-100 hover:text-slate-900"
              >
                <X size={14} weight="bold" />
              </button>
            </div>
          )}
        </header>

        {/* Pipeline: each stage is a filter */}
        <nav aria-label="Filter by stage" className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4">
          {[{ key: "", label: "All", statuses: [] as Status[], dot: "bg-slate-900" }, ...STAGES].map((stage) => {
            const active = selectedKey === stage.statuses.join(",");
            const count = stage.key ? counts[stage.key] : applications.length;
            return (
              <button
                key={stage.key || "all"}
                onClick={() => setApplicationFilters({ status: stage.statuses })}
                aria-pressed={active}
                className={`text-left rounded-xl border px-3 py-2.5 transition-all ${
                  active
                    ? "border-primary bg-white ring-1 ring-primary shadow-sm"
                    : "border-slate-300 bg-white hover:border-slate-400 hover:shadow-sm"
                }`}
              >
                <span className="flex items-center gap-1.5 text-sm text-slate-600">
                  <span className={`w-2 h-2 rounded-full ${stage.dot}`} />
                  {stage.label}
                </span>
                <span className={`block mt-0.5 text-xl font-semibold tabular-nums ${active ? "text-primary" : "text-slate-900"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </nav>

        {/* List */}
        <section className="bg-white rounded-xl border border-slate-300 shadow-sm">
          <div className="flex flex-wrap items-center gap-2 p-3 border-b border-slate-200">
            <SearchField
              value={applicationFilters.search}
              onChange={(v) => setApplicationFilters({ search: v })}
              placeholder="Search by name, title or job"
              className="flex-1 min-w-[14rem]"
            />
            <SortSelect
              value={applicationFilters.sortBy}
              onChange={(v) => setApplicationFilters({ sortBy: v })}
              options={[
                { value: "recent", label: "Newest first" },
                { value: "oldest", label: "Oldest first" },
                { value: "status", label: "By stage" },
              ]}
            />
            {hasFilters && (
              <button onClick={resetApplicationFilters} className="h-9 px-3 text-sm font-medium text-primary hover:underline">
                Clear filters
              </button>
            )}
          </div>

          {isLoading && applications.length === 0 ? (
            <ul className="divide-y divide-slate-200">
              {[1, 2, 3, 4].map((i) => (
                <li key={i} className="flex items-center gap-3 px-4 py-4 animate-pulse">
                  <span className="w-10 h-10 rounded-full bg-slate-200" />
                  <span className="flex-1 space-y-2">
                    <span className="block h-3 w-40 rounded bg-slate-200" />
                    <span className="block h-3 w-24 rounded bg-slate-100" />
                  </span>
                </li>
              ))}
            </ul>
          ) : error ? (
            <div className="px-6 py-12 text-center">
              <WarningCircle size={32} className="text-red-500 mx-auto mb-2" />
              <p className="text-sm text-slate-700">{(error as any)?.message || "Couldn't load applicants."}</p>
            </div>
          ) : visible.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <Users size={32} className="text-slate-400 mx-auto mb-2" />
              <h3 className="text-base font-semibold text-slate-900">
                {hasFilters ? "No applicants match these filters" : "No applicants yet"}
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                {hasFilters
                  ? "Try another stage or clear the search."
                  : "When talents apply to your jobs, they'll show up here."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {visible.map((app) => {
                const st = STATUS_LABEL[app.status] ?? STATUS_LABEL.pending;
                const name = app.talent?.profile?.full_name || "Unnamed talent";
                return (
                  <li key={app.id}>
                    <button
                      onClick={() => navigate(`/company/applicants/${app.id}`)}
                      className="group w-full grid grid-cols-[auto_minmax(0,1fr)_auto] md:grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_8rem_auto] items-center gap-x-4 gap-y-1 px-4 py-3.5 text-left hover:bg-slate-50 transition-colors"
                    >
                      <Avatar name={name} url={app.talent?.profile?.avatar_url} />

                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-slate-900 truncate group-hover:text-primary">
                          {name}
                        </span>
                        <span className="block text-sm text-slate-600 truncate">
                          {app.talent?.title || "No title"}
                          {app.talent?.location && (
                            <span className="text-slate-500">
                              {" "}
                              · <MapPin size={12} className="inline -mt-0.5" /> {app.talent.location}
                            </span>
                          )}
                        </span>
                      </span>

                      <span className="hidden md:block min-w-0">
                        <span className="block text-sm text-slate-800 truncate">{app.job?.title}</span>
                        <span className="block text-sm text-slate-500">Applied {timeAgo(app.applied_at)}</span>
                      </span>

                      <span className="hidden md:flex items-center gap-2 text-sm text-slate-800">
                        <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>

                      <span className="flex items-center gap-1 text-sm font-medium text-primary">
                        <span className="md:hidden flex items-center gap-1.5 text-slate-700 font-normal mr-2">
                          <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                        <span className="hidden sm:inline-flex items-center h-8 px-3 rounded-lg border border-blue-200 bg-blue-50">
                          {app.status === "pending" ? "Review" : "Open"}
                        </span>
                        <CaretRight size={14} weight="bold" className="sm:hidden" />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default CompanyApplicantsPage;
