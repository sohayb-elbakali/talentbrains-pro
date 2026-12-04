import React, { useEffect, useMemo, useState } from "react";
import { Briefcase, MagnifyingGlass, X } from "@phosphor-icons/react";
import { useAuth, useUserData } from "../../hooks/useAuth";
import { db } from "../../lib/supabase/index";
import { notify } from "../../utils/notify";
import { JobCard, type Job } from "./JobCard";
import LoadingSpinner from "../ui/LoadingSpinner";
import ConfirmationModal from "../ui/ConfirmationModal";
import { SearchField, SelectFilter, SortSelect, ToggleChip } from "../ui/FilterControls";

interface JobListProps {
  jobs?: Job[];
  showSearch?: boolean;
  loading?: boolean;
  error?: string | null;
  className?: string;
}

type Sort = "newest" | "salary";

const typeOf = (job: any): string | undefined =>
  (job.employment_type || job.job_type)?.toLowerCase();

const label = (value: string) =>
  value.replace(/[_-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const isRemote = (job: any) =>
  !!job.is_remote || !!job.remote || /remote/i.test(job.location || "");

const JobList: React.FC<JobListProps> = ({
  jobs: jobsProp,
  showSearch = true,
  loading: loadingProp,
  error: errorProp,
  className = "",
}) => {
  const { user } = useAuth();
  const { data } = useUserData(user?.id);
  const [jobs, setJobs] = useState<Job[]>(jobsProp || []);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(loadingProp || false);
  const [error, setError] = useState<string | null>(errorProp || null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [withdrawTarget, setWithdrawTarget] = useState<{ id: string; title: string } | null>(null);

  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("newest");

  const talent = data?.talent;
  const profile = data?.profile;

  useEffect(() => {
    if (jobsProp) {
      setJobs(jobsProp);
      setLoading(!!loadingProp);
      setError(errorProp || null);
      return;
    }
    const fetchJobs = async () => {
      setLoading(true);
      try {
        const { data, error } = await db.getJobs({});
        if (error) throw error;
        setJobs(data || []);
      } catch (err: any) {
        setError(err.message || "Failed to load jobs");
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, [jobsProp, loadingProp, errorProp]);

  useEffect(() => {
    if (!user || !profile || !talent) return;
    db.getApplications({ talent_id: talent.id }).then(({ data, error }: any) => {
      if (!error && data) setApplications(data);
    });
  }, [user, profile, talent]);

  const confirmWithdraw = async () => {
    if (!withdrawTarget || !talent) return;
    const id = withdrawTarget.id;
    setActionLoading(id);
    const { error } = await db.updateApplication(id, { status: "withdrawn" });
    if (error) {
      notify.showError("Couldn't withdraw the application. Please try again.");
    } else {
      notify.showSuccess("Application withdrawn");
      const { data } = await db.getApplications({ talent_id: talent.id });
      if (data) setApplications(data);
    }
    setActionLoading(null);
  };

  const types = useMemo(() => {
    const counts = new Map<string, number>();
    jobs.forEach((j) => {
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
      return true;
    });
    return [...list].sort((a: any, b: any) =>
      sort === "salary"
        ? (b.salary_max || b.salary_min || 0) - (a.salary_max || a.salary_min || 0)
        : new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    );
  }, [jobs, search, type, remoteOnly, sort]);

  const activeFilters = (search ? 1 : 0) + (type !== "all" ? 1 : 0) + (remoteOnly ? 1 : 0);
  const clearAll = () => {
    setSearch("");
    setType("all");
    setRemoteOnly(false);
  };

  return (
    <div className={className}>
      {/* Toolbar */}
      <div className="bg-white border border-slate-300 rounded-xl p-3 mb-4 flex flex-col sm:flex-row sm:items-center gap-2">
        {showSearch && (
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Search jobs"
            className="flex-1 min-w-0"
          />
        )}
        <div className="flex items-center gap-2 flex-wrap">
          <SelectFilter
            ariaLabel="Job type"
            value={type}
            onChange={setType}
            icon={<Briefcase size={15} />}
            segments={[
              { value: "all", label: "All types", count: jobs.length },
              ...types.map(([v, c]) => ({ value: v, label: label(v), count: c })),
            ]}
          />
          <ToggleChip checked={remoteOnly} onChange={setRemoteOnly} disabled={remoteCount === 0}>
            Remote <span className="text-xs text-slate-500 tabular-nums">{remoteCount}</span>
          </ToggleChip>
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

      {loading && (
        <div className="flex justify-center items-center py-12">
          <LoadingSpinner text="Loading jobs…" />
        </div>
      )}

      {error && (
        <div className="text-center p-8 bg-white rounded-xl border border-slate-300">
          <p className="text-sm font-medium text-slate-900">Couldn't load jobs</p>
          <p className="text-sm text-slate-600 mt-1">{error}</p>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="flex items-center justify-between mb-3 min-h-[24px]">
            <p className="text-sm text-slate-600">
              <span className="font-semibold text-slate-900 tabular-nums">{filteredJobs.length}</span>{" "}
              {filteredJobs.length === 1 ? "job" : "jobs"}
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

          {filteredJobs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredJobs.map((job) => {
                const application = applications.find((app) => app.job_id === job.id);
                return (
                  <JobCard
                    key={job.id}
                    job={job}
                    application={application || null}
                    onCancel={(id) => setWithdrawTarget({ id, title: job.title })}
                    actionLoading={!!application && actionLoading === application.id}
                  />
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 px-6 bg-white rounded-xl border border-dashed border-slate-300">
              <MagnifyingGlass size={24} className="text-slate-500 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-900">No jobs match your filters</p>
              <p className="text-sm text-slate-600 mt-1 mb-4">Try another job type or search term.</p>
              {activeFilters > 0 && (
                <button
                  onClick={clearAll}
                  className="h-9 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
        </>
      )}

      <ConfirmationModal
        isOpen={!!withdrawTarget}
        onClose={() => setWithdrawTarget(null)}
        onConfirm={confirmWithdraw}
        type="danger"
        title="Withdraw application?"
        message={
          <>
            Your application for <span className="font-medium text-slate-900">{withdrawTarget?.title}</span> will
            be withdrawn and the company will no longer review it. This can't be undone.
          </>
        }
        confirmText="Withdraw"
        cancelText="Keep application"
      />
    </div>
  );
};

export default JobList;
