import { useState, useEffect, useCallback } from "react";
import { User, Briefcase, MapPin, Globe, Linkedin, Github } from "lucide-react";
import { notify } from "../../utils/notify";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { db } from "../../lib/supabase/index";
import Input from "../ui/Input";
import Textarea from "../ui/Textarea";
import Button from "../ui/Button";
import Select from "../ui/Select";
import LanguagePicker from "../ui/LanguagePicker";
import SkillsSelector from "../skills/SkillsSelector";
import SetupWizard, { type WizardStep } from "../profile/SetupWizard";

interface FormData {
  full_name: string;
  title: string;
  bio: string;
  location: string;
  experience_level: string;
  years_of_experience: number | undefined;
  availability_status: string;
  remote_preference: boolean;
  timezone: string;
  languages: string[];
  hourly_rate_min: number | undefined;
  hourly_rate_max: number | undefined;
  portfolio_url: string;
  linkedin_url: string;
  github_url: string;
}

const STEPS: WizardStep[] = [
  { title: "About you", description: "Your name, title and where you are." },
  { title: "Skills & experience", description: "What you're good at. Used for matching." },
  { title: "Job search", description: "What you're looking for and how you work." },
  { title: "Links", description: "Portfolio, LinkedIn or GitHub.", optional: true },
];

const experienceLevelOptions = [
  { value: "entry", label: "Entry level (0-2 years)" },
  { value: "mid", label: "Mid level (2-5 years)" },
  { value: "senior", label: "Senior (5-10 years)" },
  { value: "lead", label: "Expert / Lead (10+ years)" },
];

const availabilityOptions = [
  { value: "available", label: "Actively looking", text: "Ready to start soon" },
  { value: "open_to_offers", label: "Open to offers", text: "Listening, not searching" },
  { value: "not_looking", label: "Not looking", text: "Just building a profile" },
];

const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const timezoneOptions = Array.from(
  new Set([localTz, "UTC", "Africa/Casablanca", "Europe/London", "Europe/Paris", "America/New_York", "America/Los_Angeles", "Asia/Dubai", "Asia/Tokyo", "Australia/Sydney"])
).map((tz) => ({ value: tz, label: tz.replace(/_/g, " ") }));

const RequiredLabel = ({ children }: { children: React.ReactNode }) => (
  <span>
    {children} <span className="text-status-critical">*</span>
  </span>
);

export default function TalentProfileCompletion() {
  const { user, profile, loadUserProfile, setProfileCompletionStatus } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [step, setStep] = useState(0);
  const [skills, setSkills] = useState<any[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    full_name: "",
    title: "",
    bio: "",
    location: "",
    experience_level: "mid",
    years_of_experience: undefined,
    availability_status: "available",
    remote_preference: true,
    timezone: localTz,
    languages: ["English"],
    hourly_rate_min: undefined,
    hourly_rate_max: undefined,
    portfolio_url: "",
    linkedin_url: "",
    github_url: "",
  });

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      try {
        const { data: talentData } = await db.getTalent(user.id);
        if (talentData) {
          setFormData({
            full_name: profile?.full_name || "",
            title: talentData.title || "",
            bio: talentData.bio || "",
            location: talentData.location || "",
            experience_level: talentData.experience_level || "mid",
            years_of_experience: talentData.years_of_experience || undefined,
            availability_status: talentData.availability_status || "available",
            remote_preference: talentData.remote_preference ?? true,
            timezone: talentData.timezone || localTz,
            languages: talentData.languages?.length ? talentData.languages : ["English"],
            hourly_rate_min: talentData.hourly_rate_min || undefined,
            hourly_rate_max: talentData.hourly_rate_max || undefined,
            portfolio_url: talentData.portfolio_url || "",
            linkedin_url: talentData.linkedin_url || "",
            github_url: talentData.github_url || "",
          });
          const { data: talentSkills } = await db.getTalentSkills(talentData.id);
          if (talentSkills) {
            setSkills(
              talentSkills.map((s: any) => ({
                skill_id: s.skill_id ?? s.id,
                skill_name: s.skill_name ?? s.name,
                proficiency_level: s.proficiency_level || 3,
                years_of_experience: s.years_of_experience || 0,
                is_primary: !!s.is_primary,
              }))
            );
          }
        } else {
          setFormData((prev) => ({ ...prev, full_name: profile?.full_name || "" }));
        }
      } catch (err) {
        console.error("Error fetching talent data:", err);
      } finally {
        setIsInitialLoading(false);
      }
    };
    fetchData();
  }, [user, profile]);

  const set = useCallback(<K extends keyof FormData>(key: K, value: FormData[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key as string] ? { ...prev, [key]: "" } : prev));
    setHasUnsavedChanges(true);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const numeric = name.includes("rate") || name === "years_of_experience";
    set(name as keyof FormData, (numeric ? (value === "" ? undefined : Number(value)) : value) as any);
  };

  const validateStep = (i: number): boolean => {
    const e: Record<string, string> = {};
    if (i === 0) {
      if (!formData.full_name.trim()) e.full_name = "Enter your name";
      if (!formData.title.trim()) e.title = "Enter your job title";
      if (!formData.location.trim()) e.location = "Enter your city or country";
    }
    if (i === 1 && skills.length === 0) e.skills = "Add at least one skill";
    if (i === 2 && formData.hourly_rate_min && formData.hourly_rate_max && formData.hourly_rate_max < formData.hourly_rate_min) {
      e.hourly_rate_max = "Must be at least the minimum";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => validateStep(step) && setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => {
    setErrors({});
    setStep((s) => Math.max(s - 1, 0));
  };

  const handleSubmit = async () => {
    if (!user) {
      notify.showError("User not found. Please log in again.");
      return;
    }
    for (const i of [0, 1, 2]) {
      if (!validateStep(i)) {
        setStep(i);
        return;
      }
    }

    setLoading(true);
    try {
      const profileResult = await db.updateProfile(user.id, { full_name: formData.full_name.trim() });
      if (profileResult.error) throw new Error(profileResult.error.message || "Failed to update profile name");

      const { data: existingTalent } = await db.getTalent(user.id);

      const talentData = {
        title: formData.title.trim(),
        bio: formData.bio.trim() || null,
        location: formData.location.trim(),
        experience_level: formData.experience_level,
        years_of_experience: formData.years_of_experience || 0,
        availability_status: formData.availability_status,
        remote_preference: formData.remote_preference,
        timezone: formData.timezone,
        languages: formData.languages,
        hourly_rate_min: formData.hourly_rate_min || null,
        hourly_rate_max: formData.hourly_rate_max || null,
        portfolio_url: formData.portfolio_url.trim() || null,
        linkedin_url: formData.linkedin_url.trim() || null,
        github_url: formData.github_url.trim() || null,
        education: [],
        certifications: [],
      };

      const result = existingTalent
        ? await db.updateTalent(existingTalent.id, talentData)
        : await db.createTalent({ profile_id: user.id, ...talentData });

      if (result.error) throw new Error(result.error.message || "Failed to save profile");

      if (result.data && skills.length > 0) {
        await db.removeTalentSkills(result.data.id);
        for (const skill of skills) {
          await db.addTalentSkill(result.data.id, skill.skill_id, skill.proficiency_level, skill.years_of_experience || 0, skill.is_primary || false);
        }
      }

      setHasUnsavedChanges(false);
      await loadUserProfile(user.id);
      notify.showSuccess("Your profile is ready!");
      setProfileCompletionStatus({ needsCompletion: false, type: "talent" });
      setTimeout(() => navigate("/talent", { replace: true }), 300);
    } catch (error: any) {
      console.error("Profile completion error:", error);
      notify.showError(error?.message || "Failed to save profile.");
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-8 rounded-xl border border-slate-300 shadow-sm text-center max-w-md">
          <h2 className="text-lg font-semibold mb-1 text-slate-900">You're not signed in</h2>
          <p className="text-sm text-slate-600 mb-4">Sign in to set up your profile.</p>
          <Button onClick={() => navigate("/")}>Go to home</Button>
        </div>
      </div>
    );
  }

  if (isInitialLoading) {
    return (
      <div className="min-h-screen bg-slate-50 py-8 px-4">
        <div className="max-w-5xl mx-auto animate-pulse">
          <div className="h-7 w-64 bg-slate-200 rounded mb-2" />
          <div className="h-4 w-80 bg-slate-200 rounded mb-6" />
          <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6">
            <div className="hidden md:block space-y-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-14 bg-slate-200/70 rounded-lg" />
              ))}
            </div>
            <div className="h-96 bg-white rounded-xl border border-slate-300" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <SetupWizard
      heading="Set up your profile"
      subheading="Four short steps. Companies see this when you apply and when we match you to jobs."
      steps={STEPS}
      current={step}
      onStepClick={(i) => {
        setErrors({});
        setStep(i);
      }}
      onBack={back}
      onNext={next}
      onFinish={handleSubmit}
      saving={loading}
      finishLabel="Finish profile"
    >
      {step === 0 && (
        <>
          <Input
            label={<RequiredLabel>Full name</RequiredLabel>}
            name="full_name"
            value={formData.full_name}
            onChange={handleChange}
            placeholder="Your full name"
            error={errors.full_name}
            leftIcon={<User size={18} className="text-slate-400" />}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Input
              label={<RequiredLabel>Job title</RequiredLabel>}
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Full Stack Developer"
              error={errors.title}
              leftIcon={<Briefcase size={18} className="text-slate-400" />}
            />
            <Input
              label={<RequiredLabel>Location</RequiredLabel>}
              name="location"
              value={formData.location}
              onChange={handleChange}
              placeholder="City, Country"
              error={errors.location}
              leftIcon={<MapPin size={18} className="text-slate-400" />}
            />
          </div>
          <Textarea
            label="Short bio"
            name="bio"
            value={formData.bio}
            onChange={handleChange}
            placeholder="Two or three sentences about what you do and what you're looking for."
            rows={4}
            helperText={`${formData.bio.trim().length} characters. 30 or more makes a stronger profile.`}
          />
        </>
      )}

      {step === 1 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Select
              label="Experience level"
              name="experience_level"
              value={formData.experience_level}
              onChange={handleChange}
              options={experienceLevelOptions}
            />
            <Input
              label="Years of experience"
              type="number"
              name="years_of_experience"
              value={formData.years_of_experience ?? ""}
              onChange={handleChange}
              placeholder="e.g. 3"
              min={0}
              max={50}
            />
          </div>
          <div>
            <p className="block text-sm font-medium text-slate-700 mb-1">
              Skills <span className="text-status-critical">*</span>
            </p>
            <p className="text-sm text-slate-500 mb-3">Star your main skills; they count more in matching.</p>
            <SkillsSelector
              selectedSkills={skills}
              onChange={(s) => {
                setSkills(s);
                setHasUnsavedChanges(true);
                if (errors.skills) setErrors((p) => ({ ...p, skills: "" }));
              }}
            />
            {errors.skills && <p className="mt-2 text-sm text-status-critical">{errors.skills}</p>}
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <div>
            <p className="block text-sm font-medium text-slate-700 mb-2">Are you looking for a job?</p>
            <div role="radiogroup" aria-label="Availability" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {availabilityOptions.map((o) => {
                const on = formData.availability_status === o.value;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => set("availability_status", o.value)}
                    className={`text-left rounded-lg border p-3 transition-colors ${
                      on ? "border-primary bg-blue-50 ring-1 ring-primary" : "border-slate-300 bg-white hover:border-slate-400"
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <span
                        className={`w-3.5 h-3.5 rounded-full border-2 ${
                          on ? "border-primary bg-primary shadow-[inset_0_0_0_2px_white]" : "border-slate-400"
                        }`}
                      />
                      {o.label}
                    </span>
                    <span className="block text-sm text-slate-600 mt-1">{o.text}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 rounded-lg border border-slate-300">
            <div className="flex-1">
              <p className="text-sm font-medium text-slate-900">Open to remote work</p>
              <p className="text-sm text-slate-500">Show me remote-friendly jobs too.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={formData.remote_preference}
              aria-label="Open to remote work"
              onClick={() => set("remote_preference", !formData.remote_preference)}
              className={`relative w-11 h-6 rounded-full transition-colors ${formData.remote_preference ? "bg-primary" : "bg-slate-300"}`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  formData.remote_preference ? "translate-x-5" : ""
                }`}
              />
            </button>
          </div>

          <div>
            <p className="block text-sm font-medium text-slate-700 mb-2">Languages you speak</p>
            <LanguagePicker value={formData.languages} onChange={(v) => set("languages", v)} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <Select label="Timezone" name="timezone" value={formData.timezone} onChange={handleChange} options={timezoneOptions} />
            <Input
              label="Min hourly rate ($)"
              type="number"
              name="hourly_rate_min"
              value={formData.hourly_rate_min ?? ""}
              onChange={handleChange}
              placeholder="Optional"
              min={0}
            />
            <Input
              label="Max hourly rate ($)"
              type="number"
              name="hourly_rate_max"
              value={formData.hourly_rate_max ?? ""}
              onChange={handleChange}
              placeholder="Optional"
              min={0}
              error={errors.hourly_rate_max}
            />
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <Input
            label="Portfolio"
            type="url"
            name="portfolio_url"
            value={formData.portfolio_url}
            onChange={handleChange}
            placeholder="https://yourportfolio.com"
            leftIcon={<Globe size={18} className="text-slate-400" />}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Input
              label="LinkedIn"
              type="url"
              name="linkedin_url"
              value={formData.linkedin_url}
              onChange={handleChange}
              placeholder="https://linkedin.com/in/..."
              leftIcon={<Linkedin size={18} className="text-slate-400" />}
            />
            <Input
              label="GitHub"
              type="url"
              name="github_url"
              value={formData.github_url}
              onChange={handleChange}
              placeholder="https://github.com/..."
              leftIcon={<Github size={18} className="text-slate-400" />}
            />
          </div>

          <div className="rounded-lg border border-slate-300 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-900 mb-2">Review</p>
            <dl className="grid grid-cols-[8rem_minmax(0,1fr)] gap-y-1.5 text-sm">
              <dt className="text-slate-500">Name</dt>
              <dd className="text-slate-900 truncate">{formData.full_name}</dd>
              <dt className="text-slate-500">Title</dt>
              <dd className="text-slate-900 truncate">{formData.title}</dd>
              <dt className="text-slate-500">Location</dt>
              <dd className="text-slate-900 truncate">{formData.location}</dd>
              <dt className="text-slate-500">Skills</dt>
              <dd className="text-slate-900 truncate">{skills.map((s) => s.skill_name).join(", ")}</dd>
              <dt className="text-slate-500">Languages</dt>
              <dd className="text-slate-900 truncate">{formData.languages.join(", ") || "None"}</dd>
            </dl>
          </div>
        </>
      )}
    </SetupWizard>
  );
}
