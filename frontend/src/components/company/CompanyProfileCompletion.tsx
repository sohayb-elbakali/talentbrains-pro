import { useState, useEffect, useCallback } from "react";
import { Building, Globe, MapPin, Calendar, Linkedin, Twitter, Facebook, User } from "lucide-react";
import { notify } from "../../utils/notify";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { db } from "../../lib/supabase/index";
import Input from "../ui/Input";
import Textarea from "../ui/Textarea";
import Button from "../ui/Button";
import Select from "../ui/Select";
import SetupWizard, { ChipToggleGroup, type WizardStep } from "../profile/SetupWizard";

interface FormData {
  full_name: string;
  name: string;
  description: string;
  website: string;
  industry: string;
  company_size: string;
  location: string;
  founded_year: string;
  culture_values: string[];
  benefits: string[];
  social_links: { linkedin: string; twitter: string; facebook: string };
}

const STEPS: WizardStep[] = [
  { title: "Your company", description: "Who you are and the company you hire for." },
  { title: "About the company", description: "What candidates read first." },
  { title: "Culture & benefits", description: "Why people would want to join.", optional: true },
  { title: "Social links", description: "Where candidates can learn more.", optional: true },
];

const industryOptions = [
  "Technology", "Healthcare", "Finance", "Education", "Retail", "Manufacturing", "Consulting",
  "Media", "Real Estate", "Transportation", "Energy", "Government", "Non-profit", "Other",
].map((opt) => ({ value: opt, label: opt }));

const companySizeOptions = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"].map((opt) => ({
  value: opt,
  label: `${opt} employees`,
}));

const cultureValueOptions = [
  "Innovation", "Collaboration", "Integrity", "Excellence", "Diversity", "Work-life balance",
  "Growth mindset", "Customer focus", "Transparency", "Sustainability",
];

const benefitOptions = [
  "Health insurance", "Dental insurance", "Retirement plan", "Paid time off", "Remote work",
  "Flexible hours", "Professional development", "Stock options", "Free meals", "Parental leave",
];

const RequiredLabel = ({ children }: { children: React.ReactNode }) => (
  <span>
    {children} <span className="text-status-critical">*</span>
  </span>
);

export default function CompanyProfileCompletion() {
  const { user, profile, loadUserProfile, setProfileCompletionStatus } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [existingCompanyId, setExistingCompanyId] = useState<string | null>(null);
  const [existingSlug, setExistingSlug] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData>({
    full_name: "",
    name: "",
    description: "",
    website: "",
    industry: "",
    company_size: "",
    location: "",
    founded_year: "",
    culture_values: [],
    benefits: [],
    social_links: { linkedin: "", twitter: "", facebook: "" },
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
        const { data: companyData } = await db.getCompany(user.id);
        if (companyData) {
          setExistingCompanyId(companyData.id);
          setExistingSlug(companyData.slug);
          setFormData({
            full_name: profile?.full_name || "",
            name: companyData.name || "",
            description: companyData.description || "",
            website: companyData.website || "",
            industry: companyData.industry || "",
            company_size: companyData.company_size || "",
            location: companyData.location || "",
            founded_year: companyData.founded_year?.toString() || "",
            culture_values: companyData.culture_values || [],
            benefits: companyData.benefits || [],
            social_links: {
              linkedin: companyData.social_links?.linkedin || "",
              twitter: companyData.social_links?.twitter || "",
              facebook: companyData.social_links?.facebook || "",
            },
          });
        } else {
          setFormData((prev) => ({ ...prev, full_name: profile?.full_name || "" }));
        }
      } catch (err) {
        console.error("Error fetching company data:", err);
      } finally {
        setIsInitialLoading(false);
      }
    };
    fetchData();
  }, [user, profile]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name.startsWith("social_links.")) {
      const field = name.split(".")[1];
      setFormData((prev) => ({ ...prev, social_links: { ...prev.social_links, [field]: value } }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    setErrors((prev) => (prev[name] ? { ...prev, [name]: "" } : prev));
    setHasUnsavedChanges(true);
  }, []);

  const validateStep = (i: number): boolean => {
    const e: Record<string, string> = {};
    if (i === 0) {
      if (!formData.full_name.trim()) e.full_name = "Enter your name";
      if (!formData.name.trim()) e.name = "Enter the company name";
      if (!formData.industry) e.industry = "Pick an industry";
      if (!formData.company_size) e.company_size = "Pick a size";
    }
    if (i === 1) {
      if (!formData.description.trim()) e.description = "Write a short description";
      if (!formData.location.trim()) e.location = "Enter a city or country";
      const y = Number(formData.founded_year);
      if (formData.founded_year && (y < 1800 || y > new Date().getFullYear())) e.founded_year = "Enter a real year";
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
    for (const i of [0, 1]) {
      if (!validateStep(i)) {
        setStep(i);
        return;
      }
    }

    setLoading(true);
    try {
      // profiles.full_name = the person; companies.name = the public company name
      const profileResult = await db.updateProfile(user.id, { full_name: formData.full_name.trim() });
      if (profileResult.error) console.error("Profile update error:", profileResult.error);

      const baseSlug = formData.name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
      const uniqueSlug = existingSlug || `${baseSlug}-${Date.now().toString(36)}`;

      const companyData = {
        name: formData.name.trim(),
        slug: uniqueSlug,
        description: formData.description.trim(),
        website: formData.website.trim() || null,
        industry: formData.industry,
        company_size: formData.company_size,
        location: formData.location.trim(),
        founded_year: formData.founded_year ? Number(formData.founded_year) : null,
        culture_values: formData.culture_values,
        benefits: formData.benefits,
        social_links: {
          linkedin: formData.social_links.linkedin.trim() || null,
          twitter: formData.social_links.twitter.trim() || null,
          facebook: formData.social_links.facebook.trim() || null,
        },
      };

      const result = existingCompanyId
        ? await db.updateCompanyById(existingCompanyId, companyData)
        : await db.createCompany({ profile_id: user.id, ...companyData });

      if (result.error) {
        throw new Error(
          result.error.code === "23505"
            ? "A company with this name already exists. Please try a different name."
            : result.error.message || "Failed to save company profile"
        );
      }

      setHasUnsavedChanges(false);
      await loadUserProfile(user.id);
      notify.showSuccess("Your company profile is ready!");
      setProfileCompletionStatus({ needsCompletion: false, type: "company" });
      setTimeout(() => navigate("/company", { replace: true }), 300);
    } catch (error: any) {
      console.error("Error updating company profile:", error);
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
          <p className="text-sm text-slate-600 mb-4">Sign in to set up your company profile.</p>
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
      heading="Set up your company"
      subheading="Four short steps. Candidates see this on your jobs and company page."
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
      finishLabel="Finish setup"
    >
      {step === 0 && (
        <>
          <Input
            label={<RequiredLabel>Your name</RequiredLabel>}
            name="full_name"
            value={formData.full_name}
            onChange={handleChange}
            placeholder="Your full name"
            error={errors.full_name}
            helperText="The person managing this account. Not shown to candidates."
            leftIcon={<User size={18} className="text-slate-400" />}
          />
          <Input
            label={<RequiredLabel>Company name</RequiredLabel>}
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g. Acme Corporation"
            error={errors.name}
            helperText="Shown on your jobs and company page."
            leftIcon={<Building size={18} className="text-slate-400" />}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Select
              label={<RequiredLabel>Industry</RequiredLabel>}
              name="industry"
              value={formData.industry}
              onChange={handleChange}
              options={industryOptions}
              placeholder="Select industry"
              error={errors.industry}
            />
            <Select
              label={<RequiredLabel>Company size</RequiredLabel>}
              name="company_size"
              value={formData.company_size}
              onChange={handleChange}
              options={companySizeOptions}
              placeholder="Team size"
              error={errors.company_size}
            />
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <Textarea
            label={<RequiredLabel>About the company</RequiredLabel>}
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="What you do, your mission, and what it's like to work with you."
            rows={5}
            error={errors.description}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Input
              label={<RequiredLabel>Location</RequiredLabel>}
              name="location"
              value={formData.location}
              onChange={handleChange}
              placeholder="City, Country"
              error={errors.location}
              leftIcon={<MapPin size={18} className="text-slate-400" />}
            />
            <Input
              label="Founded"
              type="number"
              name="founded_year"
              value={formData.founded_year}
              onChange={handleChange}
              placeholder="e.g. 2020"
              min={1800}
              max={new Date().getFullYear()}
              error={errors.founded_year}
              leftIcon={<Calendar size={18} className="text-slate-400" />}
            />
          </div>
          <Input
            label="Website"
            type="url"
            name="website"
            value={formData.website}
            onChange={handleChange}
            placeholder="https://yourcompany.com"
            leftIcon={<Globe size={18} className="text-slate-400" />}
          />
        </>
      )}

      {step === 2 && (
        <>
          <ChipToggleGroup
            label="Company values"
            options={cultureValueOptions}
            value={formData.culture_values}
            max={5}
            onChange={(v) => {
              setFormData((p) => ({ ...p, culture_values: v }));
              setHasUnsavedChanges(true);
            }}
          />
          <div className="pt-5 border-t border-slate-200">
            <ChipToggleGroup
              label="Benefits you offer"
              options={benefitOptions}
              value={formData.benefits}
              onChange={(v) => {
                setFormData((p) => ({ ...p, benefits: v }));
                setHasUnsavedChanges(true);
              }}
            />
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <Input
            label="LinkedIn"
            type="url"
            name="social_links.linkedin"
            value={formData.social_links.linkedin}
            onChange={handleChange}
            placeholder="https://linkedin.com/company/..."
            leftIcon={<Linkedin size={18} className="text-slate-400" />}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Input
              label="X (Twitter)"
              type="url"
              name="social_links.twitter"
              value={formData.social_links.twitter}
              onChange={handleChange}
              placeholder="https://x.com/..."
              leftIcon={<Twitter size={18} className="text-slate-400" />}
            />
            <Input
              label="Facebook"
              type="url"
              name="social_links.facebook"
              value={formData.social_links.facebook}
              onChange={handleChange}
              placeholder="https://facebook.com/..."
              leftIcon={<Facebook size={18} className="text-slate-400" />}
            />
          </div>

          <div className="rounded-lg border border-slate-300 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-900 mb-2">Review</p>
            <dl className="grid grid-cols-[8rem_minmax(0,1fr)] gap-y-1.5 text-sm">
              <dt className="text-slate-500">Company</dt>
              <dd className="text-slate-900 truncate">{formData.name}</dd>
              <dt className="text-slate-500">Managed by</dt>
              <dd className="text-slate-900 truncate">{formData.full_name}</dd>
              <dt className="text-slate-500">Industry</dt>
              <dd className="text-slate-900 truncate">
                {formData.industry}
                {formData.company_size && ` · ${formData.company_size} employees`}
              </dd>
              <dt className="text-slate-500">Location</dt>
              <dd className="text-slate-900 truncate">{formData.location}</dd>
              <dt className="text-slate-500">Benefits</dt>
              <dd className="text-slate-900 truncate">{formData.benefits.join(", ") || "None"}</dd>
            </dl>
          </div>
        </>
      )}
    </SetupWizard>
  );
}
