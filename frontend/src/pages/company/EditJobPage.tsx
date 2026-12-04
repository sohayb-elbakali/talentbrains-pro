import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { db } from "../../lib/supabase/index";
import JobForm from "../../components/company/JobForm";
import { notify } from "../../utils/notify";
import BackButton from "../../components/ui/BackButton";

export default function EditJobPage() {
    const { jobId } = useParams<{ jobId: string }>();
    const navigate = useNavigate();
    const [job, setJob] = useState<any>(null);
    const [jobSkills, setJobSkills] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (jobId) {
            loadJob();
        }
    }, [jobId]);

    const loadJob = async () => {
        try {
            setLoading(true);
            const { data, error } = await db.getJob(jobId!);

            if (error) {
                setError(error.message || "Failed to load job");
                return;
            }

            setJob(data);

            // Load job skills
            const { data: skillsData } = await db.getJobSkills(jobId!);
            if (skillsData) {
                const transformedSkills = skillsData.map((item: any) => ({
                    skill_id: item.skill?.id || item.skill_id,
                    skill_name: item.skill?.name || item.skill_name,
                    proficiency_level: item.proficiency_level || 3,
                    is_required: item.is_required !== undefined ? item.is_required : true,
                }));
                setJobSkills(transformedSkills);
            }
        } catch (err: any) {
            setError(err.message || "Failed to load job");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (data: any) => {
        try {
            const { error } = await db.updateJob(jobId!, data.formData);

            if (error) {
                notify.showError(error.message || "Failed to update job");
                return;
            }

            // Update skills
            if (data.skills) {
                await db.removeJobSkills(jobId!);

                for (const skill of data.skills) {
                    try {
                        await db.addJobSkill(
                            jobId!,
                            skill.skill_id,
                            skill.proficiency_level || 3,
                            skill.is_required !== undefined ? skill.is_required : true
                        );
                    } catch (skillError) {
                        // Silently handle skill addition errors
                    }
                }
            }

            notify.showSuccess("Job updated successfully!");
            navigate(`/company/jobs/${jobId}`);
        } catch (err: any) {
            notify.showError(err.message || "Failed to update job");
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <div className="h-6 w-6 rounded-full border-2 border-slate-200 border-t-primary animate-spin" role="status" aria-label="Loading" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-slate-50">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6">
                    <BackButton fallback="/company/jobs" label="All jobs" preferFallback />
                    <div className="mt-16 text-center">
                        <h2 className="text-xl font-semibold text-slate-900">Couldn't load this job</h2>
                        <p className="text-sm text-slate-600 mt-1">{error}</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6">
                <BackButton fallback={`/company/jobs/${jobId}`} label="Back to job" preferFallback />
                <header className="mt-6 mb-8">
                    <h1 className="text-2xl font-semibold text-slate-900">Edit job</h1>
                    <p className="text-sm text-slate-600 mt-1 truncate">{job?.title}</p>
                </header>

                <JobForm
                    initialValues={job}
                    initialSkills={jobSkills}
                    onSubmit={handleSubmit}
                    isEditing={true}
                />
            </div>
        </div>
    );
}

