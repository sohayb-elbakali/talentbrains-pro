import React from 'react';
import BackButton from "../../components/ui/BackButton";
import { notify } from "../../utils/notify";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import JobForm from '../../components/company/JobForm';
import { useAuth } from "../../hooks/useAuth";
import { db } from "../../lib/supabase/index";

const CreateJobPage: React.FC = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Hiring defaults from Settings pre-fill the form. Keyed on the JSON so a
  // profile refresh with the same values doesn't reset what's been typed.
  const defaultsKey = JSON.stringify((profile as any)?.preferences?.job_defaults || null);
  const jobDefaults = React.useMemo(() => {
    const d = JSON.parse(defaultsKey);
    return d ? { employment_type: d.employment_type, experience_level: d.experience_level, remote_allowed: !!d.remote_allowed } : undefined;
  }, [defaultsKey]);

  const handleSubmit = async (data: any) => {
    if (!user || !profile) {
      notify.showError("You must be signed in as a company to post a job.");
      return;
    }
    if (profile.role !== "company") {
      notify.showError("Only company accounts can post jobs.");
      return;
    }
    // Look up the company_id from the companies table using the user's profile id
    const { data: company, error: companyError } = await db.getCompany(user.id);
    if (!company || companyError) {
      console.error("Company lookup error:", companyError);
      notify.showError(
        "Could not find your company profile. Please complete your company profile first."
      );
      return;
    }

    console.log("Creating job for company:", company.id, "User:", user.id);

    // Compose job data with the correct company_id
    const jobData = {
      ...data.formData,
      company_id: company.id, // Use the real company id
      status: "active", // or 'draft' if you want
    };

    console.log("Job data to create:", jobData);

    const { data: createdJob, error } = await db.createJob(jobData);
    if (error) {
      console.error("Job creation error:", error);
      notify.showError(error.message || "Failed to create job");
      return;
    }

    // Save skills if any
    if (createdJob && data.skills && data.skills.length > 0) {
      for (const skill of data.skills) {
        try {
          await db.addJobSkill(
            createdJob.id,
            skill.skill_id,
            skill.proficiency_level || 3,
            skill.is_required !== undefined ? skill.is_required : true
          );
        } catch (skillError) {
          // Continue with other skills even if one fails
        }
      }
    }

    // Invalidate ALL jobs queries to trigger instant refresh on CompanyJobsPage
    // Using predicate to match any query key that starts with these prefixes
    queryClient.invalidateQueries({
      predicate: (query) => {
        const key = query.queryKey[0];
        return key === 'company-jobs-with-counts' ||
          key === 'company-jobs' ||
          key === 'jobs' ||
          key === 'company-dashboard';
      }
    });

    // Also remove stale data to force fresh fetch
    queryClient.removeQueries({
      predicate: (query) => {
        const key = query.queryKey[0];
        return key === 'company-jobs-with-counts' || key === 'company-jobs';
      }
    });

    notify.showSuccess("Job posted successfully!");
    navigate("/company/jobs");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6">
        <BackButton fallback="/company/jobs" label="All jobs" />
        <header className="mt-6 mb-8">
          <h1 className="text-2xl font-semibold text-slate-900">Post a job</h1>
          <p className="text-sm text-slate-600 mt-1">
            It goes live as soon as you publish. You can edit or pause it any time.
          </p>
        </header>
        <JobForm onSubmit={handleSubmit} initialValues={jobDefaults} />
      </div>
    </div>
  );
};

export default CreateJobPage;
