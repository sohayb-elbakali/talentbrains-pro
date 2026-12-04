import { AnimatePresence, motion } from "framer-motion";
import {
  Briefcase,
  Buildings,
  CalendarBlank,
  CheckCircle,
  Clock,
  FileText,
  Globe,
  MapPin,
  Upload,
  X,
  ChartBar,
  CircleNotch,
} from "@phosphor-icons/react";
import React, { useEffect, useState } from "react";
import { notify } from "../../utils/notify";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth, useUserData } from "../../hooks/useAuth";
import { db } from "../../lib/supabase/index";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import BackButton from "../../components/ui/BackButton";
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
  benefits?: string[];
  requirements?: string;
  application_deadline?: string;
  status: string;
  created_at: string;
  updated_at: string;
  company_name?: string;
  avatar_url?: string | null;
}

const APP_STATUS: Record<string, { label: string; dot: string; note: string }> = {
  pending: { label: "Applied", dot: "bg-slate-400", note: "The company hasn't reviewed it yet." },
  reviewed: { label: "Reviewed", dot: "bg-blue-300", note: "The company has looked at your application." },
  interview: { label: "Interview", dot: "bg-blue-600", note: "You've been invited to interview." },
  offer: { label: "Offer received", dot: "bg-emerald-500", note: "Congratulations — you have an offer." },
  accepted: { label: "Accepted", dot: "bg-emerald-500", note: "You accepted this offer." },
  rejected: { label: "Not selected", dot: "bg-red-400", note: "The company chose other candidates." },
  withdrawn: { label: "Withdrawn", dot: "bg-slate-300", note: "You withdrew this application." },
};

const JobDetailPage: React.FC = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, isLoading: userDataLoading, error: userDataError } = useUserData(user?.id);
  const talent = data?.talent;
  const profile = data?.profile;
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [existingApplication, setExistingApplication] = useState<any>(null);
  const [checkingApplication, setCheckingApplication] = useState(false);
  const [jobSkills, setJobSkills] = useState<any[]>([]);

  // A job opened from a shared link has no history; send Back to the job list.
  const fallback =
    profile?.role === "company" ? "/company/jobs" : profile?.role === "talent" ? "/talent/jobs" : "/jobs";

  useEffect(() => {
    const fetchJob = async () => {
      if (!jobId) return;
      try {
        const { data, error } = await db.getJob(jobId);
        if (error) {
          notify.showError("Failed to load job details");
          return;
        }
        setJob(data);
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

  useEffect(() => {
    const check = async () => {
      if (!jobId || !talent?.id) return;
      setCheckingApplication(true);
      try {
        const { data, error } = await db.getApplications({ job_id: jobId, talent_id: talent.id });
        if (!error && data && data.length > 0) setExistingApplication(data[0]);
      } finally {
        setCheckingApplication(false);
      }
    };
    check();
  }, [jobId, talent?.id]);

  // Escape closes the apply panel
  useEffect(() => {
    if (!showApplyModal) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !submitting && setShowApplyModal(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showApplyModal, submitting]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (!allowed.includes(file.type)) {
      notify.showError("Please upload a PDF or Word document");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify.showError("File size must be less than 5MB");
      return;
    }
    setResumeFile(file);
    setResumeUrl("");
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !job) {
      notify.showError("You must be logged in as a talent to apply.");
      return;
    }
    if (existingApplication) {
      notify.showError("You have already applied to this job.");
      return;
    }
    if (!coverLetter.trim()) {
      notify.showError("Please write a cover letter");
      return;
    }
    if (!resumeUrl.trim() && !resumeFile) {
      notify.showError("Please provide a resume");
      return;
    }
    if (!talent) {
      notify.showError("Please complete your profile first.");
      return;
    }

    setSubmitting(true);
    try {
      let finalResumeUrl = resumeUrl;
      if (resumeFile) {
        setUploadingResume(true);
        const fileExt = resumeFile.name.split(".").pop();
        const fileName = `${user.id}/${job.id}/${Date.now()}.${fileExt}`;
        const { supabase } = await import("../../lib/supabase/index");
        const { error: uploadError } = await supabase.storage.from("resumes").upload(fileName, resumeFile);
        if (uploadError) {
          notify.showError("Failed to upload resume. Please use a resume link instead.");
          return;
        }
        const {
          data: { publicUrl },
        } = supabase.storage.from("resumes").getPublicUrl(fileName);
        finalResumeUrl = publicUrl;
        setUploadingResume(false);
      }

      const { data: newApplication, error } = await db.createApplication({
        job_id: job.id,
        talent_id: talent.id,
        status: "pending",
        cover_letter: coverLetter,
        custom_resume_url: finalResumeUrl || undefined,
        applied_at: new Date().toISOString(),
      });
      if (error) {
        notify.showError("Failed to submit application");
      } else {
        notify.showSuccess("Application submitted!");
        setExistingApplication(newApplication);
        setShowApplyModal(false);
        setCoverLetter("");
        setResumeUrl("");
        setResumeFile(null);
      }
    } catch {
      notify.showError("An unexpected error occurred.");
    } finally {
      setSubmitting(false);
      setUploadingResume(false);
    }
  };

  const backButton = <BackButton fallback={fallback} label="Back to jobs" />;

  if (userDataLoading || loading) return <LoadingSpinner fullScreen />;

  if (userDataError || !job) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
          {backButton}
          <div className="mt-16 text-center">
            <h2 className="text-xl font-semibold text-slate-900">
              {userDataError ? "Something went wrong" : "This job isn't available"}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {userDataError ? userDataError.message : "It may have been closed or removed."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const salary = salaryText(job);
  const isOpen = job.status === "active";
  const appStatus = existingApplication ? APP_STATUS[existingApplication.status] ?? APP_STATUS.pending : null;

  const facts = [
    { icon: Briefcase, label: "Job type", value: pretty(job.employment_type) },
    { icon: ChartBar, label: "Experience", value: pretty(job.experience_level) },
    { icon: MapPin, label: "Location", value: job.location },
    { icon: Globe, label: "Workplace", value: workplace(job.remote_allowed) },
    { icon: CalendarBlank, label: "Posted", value: timeAgo(job.created_at) },
    { icon: Clock, label: "Apply by", value: longDate(job.application_deadline) },
  ].filter((f) => f.value);

  const applyBlock = checkingApplication ? (
    <div className="h-10 w-full rounded-lg bg-slate-100 animate-pulse" />
  ) : existingApplication && appStatus ? (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <CheckCircle size={18} weight="fill" className="text-emerald-600" />
        You applied {timeAgo(existingApplication.applied_at || existingApplication.created_at)}
      </div>
      <div className="mt-2 flex items-center gap-2 text-sm text-slate-700">
        <span className={`w-2 h-2 rounded-full ${appStatus.dot}`} />
        <span className="font-medium">{appStatus.label}</span>
      </div>
      <p className="mt-1 text-xs text-slate-600">{appStatus.note}</p>
    </div>
  ) : (
    <button
      onClick={() => (user ? setShowApplyModal(true) : navigate("/"))}
      disabled={!isOpen}
      className="w-full h-10 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
    >
      {!isOpen ? "No longer accepting applications" : !user ? "Sign in to apply" : "Apply now"}
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-24 lg:pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {/* Back */}
        <div className="flex items-center gap-3 mb-6 min-w-0">
          {backButton}
          <span className="hidden sm:block text-sm text-slate-500 truncate">
            Jobs <span className="mx-1 text-slate-400">/</span>
            <span className="text-slate-700">{job.title}</span>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
          {/* Main column */}
          <main className="space-y-6 min-w-0">
            {/* Header */}
            <section className="bg-white rounded-xl border border-slate-300 shadow-sm p-6">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden flex-shrink-0">
                  {job.avatar_url ? (
                    <img src={job.avatar_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Buildings size={26} className="text-slate-500" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-600">{job.company_name}</p>
                  <h1 className="text-2xl font-semibold text-slate-900 leading-tight mt-0.5">{job.title}</h1>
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
                    <span className="inline-flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${isOpen ? "bg-emerald-500" : "bg-slate-400"}`} />
                      {isOpen ? "Actively hiring" : pretty(job.status)}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* About */}
            <section className="bg-white rounded-xl border border-slate-300 shadow-sm p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-3">About the role</h2>
              <div className="text-[15px] leading-7 text-slate-700 whitespace-pre-wrap break-words max-w-prose">
                {job.description || "No description provided."}
              </div>

              {job.requirements && (
                <>
                  <h3 className="text-base font-semibold text-slate-900 mt-8 mb-3">Requirements</h3>
                  <div className="text-[15px] leading-7 text-slate-700 whitespace-pre-wrap break-words max-w-prose">
                    {job.requirements}
                  </div>
                </>
              )}
            </section>

            {/* Skills */}
            {jobSkills.length > 0 && (
              <section className="bg-white rounded-xl border border-slate-300 shadow-sm p-6">
                <h2 className="text-base font-semibold text-slate-900">Skills</h2>
                <p className="text-sm text-slate-600 mt-0.5 mb-4">Bars show the expected level, from beginner to expert.</p>
                <JobSkillsList rows={jobSkills} />
              </section>
            )}

            {/* Benefits */}
            {job.benefits && job.benefits.length > 0 && (
              <section className="bg-white rounded-xl border border-slate-300 shadow-sm p-6">
                <h2 className="text-base font-semibold text-slate-900 mb-3">Benefits</h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {job.benefits.map((b) => (
                    <li key={b} className="flex items-start gap-2 text-sm text-slate-700">
                      <CheckCircle size={18} className="text-emerald-600 flex-shrink-0 mt-px" />
                      {b}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </main>

          {/* Sidebar */}
          <aside className="lg:sticky lg:top-6 space-y-4">
            <div className="bg-white rounded-xl border border-slate-300 shadow-sm p-5">
              <p className="text-xs font-medium text-slate-500">Salary</p>
              <p className="text-xl font-semibold text-slate-900 tabular-nums mt-0.5">
                {salary ?? <span className="text-base font-medium text-slate-500">Not disclosed</span>}
              </p>

              <div className="mt-4">{applyBlock}</div>

              {facts.length > 0 && (
                <dl className="mt-5 pt-4 border-t border-slate-200 space-y-3">
                  {facts.map(({ icon: Icon, label, value }) => (
                    <div key={label} className="flex items-center justify-between gap-3 text-sm">
                      <dt className="flex items-center gap-2 text-slate-600">
                        <Icon size={16} className="text-slate-500" />
                        {label}
                      </dt>
                      <dd className="font-medium text-slate-900 text-right truncate">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>

            {job.company_name && (
              <div className="bg-white rounded-xl border border-slate-300 shadow-sm p-5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden flex-shrink-0">
                  {job.avatar_url ? (
                    <img src={job.avatar_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Buildings size={20} className="text-slate-500" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">Posted by</p>
                  <p className="text-sm font-semibold text-slate-900 truncate">{job.company_name}</p>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>

      {/* Mobile: apply bar pinned to the bottom */}
      {!existingApplication && !checkingApplication && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-300 px-4 py-3 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 truncate">{job.title}</p>
            {salary && <p className="text-xs text-slate-600 tabular-nums">{salary}</p>}
          </div>
          <button
            onClick={() => (user ? setShowApplyModal(true) : navigate("/"))}
            disabled={!isOpen}
            className="h-10 px-5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 disabled:opacity-50"
          >
            {!user ? "Sign in" : "Apply"}
          </button>
        </div>
      )}

      {/* Apply panel */}
      <AnimatePresence>
        {showApplyModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="absolute inset-0 bg-slate-900/40"
              onClick={() => !submitting && setShowApplyModal(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="apply-title"
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className="relative w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-xl"
            >
              <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-slate-200">
                <div className="min-w-0">
                  <h2 id="apply-title" className="text-base font-semibold text-slate-900">
                    Apply for {job.title}
                  </h2>
                  <p className="text-sm text-slate-600">{job.company_name}</p>
                </div>
                <button
                  onClick={() => setShowApplyModal(false)}
                  disabled={submitting}
                  aria-label="Close"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleApply}>
                <div className="px-6 py-5 space-y-5">
                  {profile && (
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-sm font-semibold text-slate-700">
                        {profile.full_name?.charAt(0) || "U"}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{profile.full_name}</p>
                        <p className="text-xs text-slate-600 truncate">{profile.email}</p>
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="cover-letter" className="block text-sm font-medium text-slate-800 mb-1.5">
                      Cover letter
                    </label>
                    <textarea
                      id="cover-letter"
                      className="w-full min-h-[120px] rounded-lg border border-slate-300 p-3 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 resize-y"
                      value={coverLetter}
                      onChange={(e) => setCoverLetter(e.target.value)}
                      placeholder="A few sentences on why you're a great fit for this role"
                      required
                    />
                  </div>

                  <div>
                    <span className="block text-sm font-medium text-slate-800 mb-1.5">Resume</span>
                    <input
                      type="file"
                      id="resume-upload"
                      className="sr-only"
                      accept=".pdf,.doc,.docx"
                      onChange={handleFileChange}
                    />
                    <label
                      htmlFor="resume-upload"
                      className={`flex items-center gap-3 rounded-lg border border-dashed p-3 cursor-pointer transition-colors ${
                        resumeFile ? "border-primary bg-blue-50" : "border-slate-300 hover:border-slate-400 hover:bg-slate-50"
                      }`}
                    >
                      {resumeFile ? (
                        <FileText size={20} className="text-primary flex-shrink-0" />
                      ) : (
                        <Upload size={20} className="text-slate-500 flex-shrink-0" />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-slate-900 truncate">
                          {resumeFile ? resumeFile.name : "Upload a file"}
                        </span>
                        <span className="block text-xs text-slate-600">
                          {resumeFile ? "Click to replace" : "PDF or Word, up to 5 MB"}
                        </span>
                      </span>
                    </label>
                    <div className="flex items-center gap-3 my-3">
                      <span className="h-px flex-1 bg-slate-200" />
                      <span className="text-xs text-slate-500">or paste a link</span>
                      <span className="h-px flex-1 bg-slate-200" />
                    </div>
                    <input
                      type="url"
                      className="w-full h-9 rounded-lg border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:bg-slate-50 disabled:text-slate-500"
                      value={resumeUrl}
                      onChange={(e) => {
                        setResumeUrl(e.target.value);
                        if (e.target.value) setResumeFile(null);
                      }}
                      placeholder="https://…"
                      disabled={!!resumeFile}
                    />
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 px-6 py-4 bg-slate-50 border-t border-slate-200 rounded-b-xl">
                  <button
                    type="button"
                    onClick={() => setShowApplyModal(false)}
                    disabled={submitting}
                    className="h-10 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || uploadingResume || !coverLetter.trim() || (!resumeUrl.trim() && !resumeFile)}
                    className="h-10 px-5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 inline-flex items-center justify-center gap-2"
                  >
                    {submitting || uploadingResume ? (
                      <>
                        <CircleNotch size={16} className="animate-spin" />
                        {uploadingResume ? "Uploading…" : "Submitting…"}
                      </>
                    ) : (
                      "Submit application"
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default JobDetailPage;
