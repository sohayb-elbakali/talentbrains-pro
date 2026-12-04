import { Briefcase, MagnifyingGlass, X } from "@phosphor-icons/react";
import { SearchField, SelectFilter, SortSelect, ToggleChip } from "../../components/ui/FilterControls";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { JobCard, type Job } from "../../components/jobs/JobCard";
import { db } from "../../lib/supabase/index";
import { useAuth } from "../../hooks/useAuth";
import { JobCardSkeleton } from "../../components/ui/Skeleton";

type Sort = "newest" | "salary";

const typeOf = (job: any): string | undefined =>
  (job.employment_type || job.job_type)?.toLowerCase();

const label = (value: string) =>
  value.replace(/[_-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const isRemote = (job: any) =>
  !!job.is_remote || !!job.remote || /remote/i.test(job.location || "");

const JobsPage: React.FC = () => {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [type, setType] = useState<string>("all");
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [hideApplied, setHideApplied] = useState(false);
  const [sort, setSort] = useState<Sort>("newest");

  const { data: jobs = [], isLoading: jobsLoading, error: jobsError } = useQuery({
    queryKey: ["all-jobs-page"],
    queryFn: async () => {
      const { data, error } = await db.getJobs({ showAll: true });
      if (error) throw error;
      return data || [];
    },
    staleTime: 30 * 60 * 1000,
    gcTime: 2 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  const { data: talentData } = useQuery({
    queryKey: ["user-talent", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await db.getTalent(user.id);
      return data;
    },
    enabled: !!user?.id,
    staleTime: 30 * 60 * 1000,
    gcTime: 2 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  // Keep the cached value JSON-safe. The query cache is persisted to
  // localStorage through JSON.stringify, and a Map serializes to `{}` — so a
  // Map stored here comes back from a reload as a plain object and blows up
  // on `.get`. Cache the array; derive the lookup on the client.
  const { data: applications = [] } = useQuery({
    queryKey: ["user-applications-map", talentData?.id],
    queryFn: async () => {
      if (!talentData?.id) return [];
      const { data: applicationsData } = await db.getApplications({
        talent_id: talentData.id,
      });
      return applicationsData || [];
    },
    enabled: !!talentData?.id,
    staleTime: 30 * 60 * 1000,
    gcTime: 2 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  const applicationsMap = useMemo(() => {
    const appMap = new Map<string, any>();
    // Tolerate a legacy persisted entry that was written as an object.
    const list = Array.isArray(applications) ? applications : Object.values(applications ?? {});
    list.forEach((app: any) => {
      if (app?.job_id) appMap.set(app.job_id, app);
    });
    return appMap;
  }, [applications]);

  // Job types actually present in the data, with counts, most common first.
  const types = useMemo(() => {
    const counts = new Map<string, number>();
    jobs.forEach((j: any) => {
      const t = typeOf(j);
      if (t) counts.set(t, (counts.get(t) || 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [jobs]);

  const remoteCount = useMemo(() => jobs.filter(isRemote).length, [jobs]);

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = jobs.filter((job: any) => {
      if (q) {
        const hay = `${job.title} ${job.company_name ?? ""} ${job.location ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (type !== "all" && typeOf(job) !== type) return false;
      if (remoteOnly && !isRemote(job)) return false;
      if (hideApplied && applicationsMap.has(job.id)) return false;
      return true;
    });

    return [...list].sort((a: any, b: any) => {
      if (sort === "salary") {
        return (b.salary_max || b.salary_min || 0) - (a.salary_max || a.salary_min || 0);
      }
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });
  }, [jobs, search, type, remoteOnly, hideApplied, sort, applicationsMap]);

  const isInitialLoading = jobsLoading && jobs.length === 0;
  const activeFilters = (search ? 1 : 0) + (type !== "all" ? 1 : 0) + (remoteOnly ? 1 : 0) + (hideApplied ? 1 : 0);

  const clearAll = () => {
    setSearch("");
    setType("all");
    setRemoteOnly(false);
    setHideApplied(false);
  };

  const typeTabs: [string, number][] = [["all", jobs.length], ...types];

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <header className="mb-6">
          <h1 className="text-2xl font-semibold text-slate-900">Browse jobs</h1>
          <p className="text-sm text-slate-600 mt-1">
            {jobs.length} open {jobs.length === 1 ? "role" : "roles"} from companies hiring now
          </p>
        </header>

        {/* Filter panel */}
        <div className="bg-white border border-slate-300 rounded-xl mb-6 p-3">
          <div className="flex flex-col md:flex-row md:items-center gap-2">
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder="Search by title, company or city"
              className="flex-1 min-w-0"
            />

            <div className="flex items-center gap-2 flex-wrap">
              <SelectFilter
                ariaLabel="Job type"
                value={type}
                onChange={setType}
                icon={<Briefcase size={15} />}
                segments={typeTabs.map(([value, count]) => ({
                  value,
                  label: value === "all" ? "All types" : label(value),
                  count,
                }))}
              />
              <ToggleChip checked={remoteOnly} onChange={setRemoteOnly} disabled={remoteCount === 0}>
                Remote <span className="text-xs text-slate-600 tabular-nums">{remoteCount}</span>
              </ToggleChip>
              {applicationsMap.size > 0 && (
                <ToggleChip checked={hideApplied} onChange={setHideApplied}>
                  Hide applied
                </ToggleChip>
              )}
              <SortSelect<Sort>
                ariaLabel="Sort jobs"
                value={sort}
                onChange={setSort}
                options={[
                  { value: "newest", label: "Newest" },
                  { value: "salary", label: "Highest salary" },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Result summary */}
        {!isInitialLoading && !jobsError && (
          <div className="flex items-center justify-between mb-4 min-h-[24px]">
            <p className="text-sm text-slate-600">
              <span className="font-medium text-slate-900 tabular-nums">{filteredJobs.length}</span>{" "}
              {filteredJobs.length === 1 ? "result" : "results"}
            </p>
            {activeFilters > 0 && (
              <button
                onClick={clearAll}
                className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                <X size={14} /> Clear filters
              </button>
            )}
          </div>
        )}

        {isInitialLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <JobCardSkeleton key={i} />
            ))}
          </div>
        )}

        {jobsError && (
          <div className="bg-white border border-slate-300 rounded-xl p-8 text-center max-w-md mx-auto">
            <p className="text-sm font-medium text-slate-900">Couldn't load jobs</p>
            <p className="text-sm text-slate-600 mt-1">{(jobsError as any)?.message}</p>
          </div>
        )}

        {!isInitialLoading && !jobsError && (
          filteredJobs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredJobs.map((job: Job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  linkTo={`/jobs/${job.id}`}
                  application={applicationsMap.get(job.id)}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-dashed border-slate-400 py-14 px-6 text-center">
              <MagnifyingGlass size={24} className="mx-auto mb-3 text-slate-500" />
              <p className="text-sm font-medium text-slate-900">No jobs match your filters</p>
              <p className="text-sm text-slate-600 mt-1 mb-4">Try a broader search or another job type.</p>
              {activeFilters > 0 && (
                <button
                  onClick={clearAll}
                  className="inline-flex items-center h-9 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Clear filters
                </button>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default JobsPage;
