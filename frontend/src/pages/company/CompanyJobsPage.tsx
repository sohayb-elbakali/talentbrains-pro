import { PencilSimple, Plus, Trash, Briefcase, MapPin, Calendar, CurrencyDollar, Users, WifiX, ArrowClockwise } from '@phosphor-icons/react';
import React, { useState } from 'react';
import { notify } from "../../utils/notify";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../hooks/useAuth";
import { useNetworkStatus } from "../../hooks/useNetworkResilience";
import { db } from "../../lib/supabase/index";
import { useRealtimeQuery } from "../../hooks/useRealtimeQuery";
import ConfirmationModal from "../../components/ui/ConfirmationModal";

// Define the type for a job object
interface Job {
  id: string;
  title: string;
  status: string;
  created_at: string;
  location?: string;
  employment_type?: string;
  salary_min?: number;
  salary_max?: number;
  views_count?: number;
  applications_count?: number;
}

// Status reads as a small dot + plain label. Only "active" carries color.
const STATUS: Record<string, { label: string; dot: string }> = {
  active: { label: 'Active', dot: 'bg-status-positive' },
  paused: { label: 'Paused', dot: 'bg-slate-400' },
  draft: { label: 'Draft', dot: 'bg-slate-300' },
  closed: { label: 'Closed', dot: 'bg-slate-300' },
  archived: { label: 'Archived', dot: 'bg-slate-300' },
};

const compact = (n: number) =>
  n >= 1000 ? `${Math.round(n / 1000)}k` : n.toLocaleString();

const formatSalary = (min?: number, max?: number) => {
  if (!min && !max) return null;
  if (min && max && min !== max) return `${compact(min)} – ${compact(max)}`;
  return compact((min || max) as number);
};

const formatDate = (iso: string) => {
  const d = new Date(iso);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
};

const CompanyJobsPage: React.FC = () => {
  const { user } = useAuth();
  const { isOnline } = useNetworkStatus();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [jobToDelete, setJobToDelete] = useState<{ id: string; title: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch company data with real-time updates
  const { data: companyData, error: companyError } = useRealtimeQuery({
    queryKey: ['company', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data, error } = await db.getCompany(user.id);
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
    staleTime: 10 * 60 * 1000, // 10 minutes
    table: 'companies',
    filter: `profile_id=eq.${user?.id}`,
  });

  // Fetch jobs with real-time updates
  const { data: jobs = [], isLoading: loading, error: jobsError, refetch } = useRealtimeQuery({
    queryKey: ['company-jobs-with-counts', companyData?.id],
    queryFn: async () => {
      if (!companyData?.id) return [];
      const { data, error } = await db.getJobs({ company_id: companyData.id });
      if (error) throw error;

      const jobsWithCounts = await Promise.all(
        (data || []).map(async (job: Job) => {
          const { data: count } = await db.getJobApplicationCount(job.id);
          return {
            ...job,
            applications_count: count || 0,
          };
        })
      );
      return jobsWithCounts;
    },
    enabled: !!companyData?.id,
    staleTime: 5 * 60 * 1000,
    table: 'jobs,applications',
    filter: `company_id=eq.${companyData?.id}`,
  });

  const error = companyError || jobsError;

  // Open delete confirmation modal
  const openDeleteModal = (job: Job) => {
    setJobToDelete({ id: job.id, title: job.title });
    setDeleteModalOpen(true);
  };

  // Handle delete confirmation
  const handleDeleteConfirm = async () => {
    if (!jobToDelete) return;

    setIsDeleting(true);
    setDeleteModalOpen(false); // Close modal immediately for better UX

    try {
      const { error: deleteError } = await db.deleteJob(jobToDelete.id);

      if (deleteError) {
        notify.showError(`Failed to delete "${jobToDelete.title}"`);
        throw deleteError;
      }

      // Invalidate ALL jobs queries using predicate to match any query key
      queryClient.invalidateQueries({
        predicate: (query) => {
          const key = query.queryKey[0];
          return key === 'company-jobs-with-counts' ||
            key === 'company-jobs' ||
            key === 'jobs' ||
            key === 'company-dashboard';
        }
      });

      // Force refetch the current query
      await refetch();

      notify.showJobDeletedSuccess();
    } catch (err) {
      console.error('Delete error:', err);
    } finally {
      setIsDeleting(false);
      setJobToDelete(null);
    }
  };

  // Only show skeleton on initial load (no cached data)
  const isInitialLoading = loading && jobs.length === 0;

  if (isInitialLoading) {
    return (
      <div className="min-h-screen bg-slate-50 py-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-8">
            <div className="space-y-2">
              <div className="h-7 w-48 bg-slate-200 rounded-md animate-pulse" />
              <div className="h-4 w-64 bg-slate-100 rounded-md animate-pulse" />
            </div>
            <div className="h-10 w-32 bg-slate-200 rounded-lg animate-pulse" />
          </div>
          <div className="bg-white rounded-xl border border-slate-300 divide-y divide-slate-200">
            {[1, 2, 3].map((i) => (
              <div key={i} className="px-6 py-5 flex items-center gap-6">
                <div className="flex-1 space-y-2.5">
                  <div className="h-5 w-56 bg-slate-200 rounded animate-pulse" />
                  <div className="h-4 w-80 bg-slate-100 rounded animate-pulse" />
                </div>
                <div className="h-8 w-28 bg-slate-100 rounded-lg animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Error state with offline handling
  if (error) {
    const isNetworkError = !isOnline || (error as any)?.message?.includes('fetch');

    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-slate-50">
        <div className="text-center p-8 max-w-md">
          <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <WifiX size={24} className="text-slate-600" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900 mb-1">
            {!isOnline ? "You're offline" : "Couldn't load your jobs"}
          </h2>
          <p className="text-sm text-slate-600 mb-6">
            {isNetworkError
              ? 'Check your internet connection and try again.'
              : (error as any)?.message || 'Something went wrong while fetching your jobs.'}
          </p>
          <button
            onClick={() => window.location.reload()}
            disabled={!isOnline}
            className="inline-flex items-center gap-2 h-10 px-4 bg-primary hover:bg-primary/90 disabled:opacity-50 text-white rounded-lg font-medium text-sm transition-colors"
          >
            <ArrowClockwise size={16} />
            Try again
          </button>
        </div>
      </div>
    );
  }

  const activeCount = jobs.filter((j: Job) => j.status === 'active').length;

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Job postings</h1>
            <p className="text-sm text-slate-600 mt-1">
              {jobs.length === 0
                ? 'Manage your open roles and the people applying to them.'
                : `${jobs.length} ${jobs.length === 1 ? 'posting' : 'postings'} · ${activeCount} active`}
            </p>
          </div>
          <Link
            to="/company/jobs/create"
            className="inline-flex items-center justify-center gap-2 h-10 px-4 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <Plus size={16} weight="bold" />
            Post a job
          </Link>
        </div>

        {jobs.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-300 px-6 py-16 text-center">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Briefcase size={22} className="text-slate-600" />
            </div>
            <h2 className="text-base font-semibold text-slate-900 mb-1">No job postings yet</h2>
            <p className="text-sm text-slate-600 mb-6 max-w-sm mx-auto">
              Post your first role and matching candidates will start showing up here.
            </p>
            <Link
              to="/company/jobs/create"
              className="inline-flex items-center gap-2 h-10 px-4 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              <Plus size={16} weight="bold" />
              Post a job
            </Link>
          </div>
        ) : (
          <ul className="bg-white rounded-xl border border-slate-300 divide-y divide-slate-200 overflow-hidden">
            {jobs.map((job: Job) => {
              const status = STATUS[job.status] ?? { label: job.status, dot: 'bg-slate-300' };
              const salary = formatSalary(job.salary_min, job.salary_max);

              return (
                <li
                  key={job.id}
                  className="group relative flex flex-col sm:flex-row sm:items-center gap-4 px-6 py-5 hover:bg-slate-50 transition-colors"
                >
                  {/* Main info — the whole area links to the job */}
                  <Link
                    to={`/company/jobs/${job.id}`}
                    className="flex-1 min-w-0 rounded-md focus-visible:outline-offset-4"
                  >
                    <div className="flex items-center gap-3 mb-1.5">
                      <h3 className="text-base font-semibold text-slate-900 truncate">
                        {job.title}
                      </h3>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 flex-shrink-0">
                        <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} aria-hidden="true" />
                        {status.label}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin size={14} className="text-slate-500" />
                        {job.location || 'Remote'}
                      </span>
                      <span className="inline-flex items-center gap-1.5 capitalize">
                        <Briefcase size={14} className="text-slate-500" />
                        {job.employment_type?.replace('_', ' ') || 'Full-time'}
                      </span>
                      {salary && (
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <CurrencyDollar size={14} className="text-slate-500" />
                          {salary}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar size={14} className="text-slate-500" />
                        Posted {formatDate(job.created_at)}
                      </span>
                    </div>
                  </Link>

                  {/* Actions */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => navigate(`/company/applicants?job=${job.id}`)}
                      className="inline-flex items-center gap-2 h-9 px-3 mr-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-400 transition-colors"
                    >
                      <Users size={16} className="text-slate-500" />
                      <span className="tabular-nums">{job.applications_count || 0}</span>
                      <span>{job.applications_count === 1 ? 'applicant' : 'applicants'}</span>
                    </button>
                    <button
                      onClick={() => navigate(`/company/jobs/${job.id}/edit`)}
                      aria-label={`Edit ${job.title}`}
                      title="Edit"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                    >
                      <PencilSimple size={18} />
                    </button>
                    <button
                      onClick={() => openDeleteModal(job)}
                      disabled={isDeleting}
                      aria-label={`Delete ${job.title}`}
                      title="Delete"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-red-500 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Trash size={18} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteModalOpen}
        onClose={() => {
          if (!isDeleting) {
            setDeleteModalOpen(false);
            setJobToDelete(null);
          }
        }}
        onConfirm={handleDeleteConfirm}
        title="Delete Job Posting"
        message={
          <div className="space-y-3">
            <p>
              Are you sure you want to delete <span className="font-bold">"{jobToDelete?.title}"</span>?
            </p>
            <p className="text-sm text-slate-600">
              This will permanently remove the job posting and all associated applications. This action cannot be undone.
            </p>
          </div>
        }
        confirmText={isDeleting ? "Deleting..." : "Delete Job"}
        cancelText="Cancel"
        type="danger"
      />
    </div>
  );
};

export default CompanyJobsPage;
