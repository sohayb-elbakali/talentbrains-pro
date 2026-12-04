import {
  Camera,
  Certificate,
  FileText,
  GithubLogo,
  Globe,
  GraduationCap,
  LinkedinLogo,
  MapPin,
  PencilSimple,
  User,
} from "@phosphor-icons/react";
import { useState, type ElementType, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { notify } from "../../utils/notify";
import AvatarSelector from "../../components/ui/AvatarSelector";
import TalentProfileUpdateModal from "../../components/talent/TalentProfileUpdateModal";
import TalentSkillsList from "../../components/talent/TalentSkillsList";
import { useAuth, useUserData } from "../../hooks/useAuth";
import { db } from "../../lib/supabase/index";
import { skills as skillsApi } from "../../lib/supabase/database/skills";
import { longDate, money, pretty } from "../../lib/jobFormat";

const card = "bg-white rounded-xl border border-slate-300 shadow-sm";

const AVAILABILITY: Record<string, { label: string; dot: string }> = {
  available: { label: "Actively looking", dot: "bg-emerald-500" },
  open_to_offers: { label: "Open to offers", dot: "bg-blue-500" },
  not_looking: { label: "Not looking", dot: "bg-slate-400" },
};

const initials = (name?: string) =>
  (name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2.5 text-sm">
      <dt className="text-slate-600">{label}</dt>
      <dd className="text-slate-900 text-right min-w-0">{children}</dd>
    </div>
  );
}

const range = (min?: number | null, max?: number | null, suffix = "") => {
  if (min && max) return `${money(min)} – ${money(max)}${suffix}`;
  if (min) return `From ${money(min)}${suffix}`;
  if (max) return `Up to ${money(max)}${suffix}`;
  return null;
};

export default function TalentProfilePage() {
  const { user } = useAuth();
  const { data, isLoading, error, refetch } = useUserData(user?.id);
  const [editOpen, setEditOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);

  const talent: any = data?.talent;
  const profile: any = data?.profile;

  const { data: talentSkills = [] } = useQuery({
    queryKey: ["talent-skills", talent?.id],
    queryFn: async () => (await skillsApi.getTalentSkills(talent!.id)).data || [],
    enabled: !!talent?.id,
  });

  const onUpdated = async () => {
    setEditOpen(false);
    await refetch();
  };

  const onAvatar = async (avatarUrl: string) => {
    if (!user?.id) return;
    const { error } = await db.updateProfile(user.id, { avatar_url: avatarUrl });
    if (error) return notify.showError("Couldn't update your photo");
    await refetch();
    notify.showSuccess("Photo updated");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="h-6 w-6 rounded-full border-2 border-slate-200 border-t-primary animate-spin" role="status" aria-label="Loading" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 text-center">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Couldn't load your profile</h2>
          <p className="text-sm text-slate-600 mt-1">{(error as Error).message}</p>
          <button
            onClick={() => refetch()}
            className="mt-4 h-9 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium hover:bg-slate-50"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!talent) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
          <span className="mx-auto w-14 h-14 rounded-full bg-blue-50 text-primary flex items-center justify-center mb-4">
            <User size={28} />
          </span>
          <h1 className="text-2xl font-semibold text-slate-900">Set up your profile</h1>
          <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
            Add your title, skills and experience so companies can find you and we can match you with the right jobs.
          </p>
          <button
            onClick={() => setEditOpen(true)}
            className="mt-6 h-10 px-5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90"
          >
            Complete your profile
          </button>
        </div>
        <TalentProfileUpdateModal isOpen={editOpen} onClose={() => setEditOpen(false)} onUpdate={onUpdated} />
      </div>
    );
  }

  // profiles.full_name is the talent's own name.
  const name = profile?.full_name || "Your name";
  const availability = AVAILABILITY[talent.availability_status] ?? AVAILABILITY.available;

  const checklist = [
    { done: !!profile?.avatar_url, label: "Add a photo", photo: true },
    { done: !!talent.title, label: "Add a job title" },
    { done: (talent.bio || "").trim().length >= 30, label: "Write a short bio" },
    { done: !!talent.location, label: "Add your location" },
    { done: talentSkills.length > 0, label: "Add skills" },
    { done: !!talent.resume_url, label: "Upload a resume" },
    { done: !!(talent.portfolio_url || talent.github_url || talent.linkedin_url), label: "Add a link" },
  ];
  const strength = Math.round((checklist.filter((c) => c.done).length / checklist.length) * 100);
  const missing = checklist.filter((c) => !c.done);

  const links = [
    talent.portfolio_url && { href: talent.portfolio_url, label: "Portfolio", icon: Globe },
    talent.github_url && { href: talent.github_url, label: "GitHub", icon: GithubLogo },
    talent.linkedin_url && { href: talent.linkedin_url, label: "LinkedIn", icon: LinkedinLogo },
    talent.resume_url && { href: talent.resume_url, label: "Resume", icon: FileText },
  ].filter(Boolean) as { href: string; label: string; icon: ElementType }[];

  const salary = range(talent.salary_expectation_min, talent.salary_expectation_max, " / year");
  const hourly = range(talent.hourly_rate_min, talent.hourly_rate_max, " / hour");
  const education: any[] = talent.education || [];
  const certifications: any[] = talent.certifications || [];

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {/* Header */}
        <section className={`${card} p-6 mb-6`}>
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="relative w-20 h-20 flex-shrink-0">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="" className="w-20 h-20 rounded-full object-cover border border-slate-200" />
              ) : (
                <span className="w-20 h-20 rounded-full bg-blue-50 border border-blue-100 text-primary text-2xl font-semibold flex items-center justify-center">
                  {initials(name)}
                </span>
              )}
              <button
                onClick={() => setAvatarOpen(true)}
                aria-label="Change photo"
                title="Change photo"
                className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-white border border-slate-300 shadow-sm text-slate-700 flex items-center justify-center hover:bg-slate-50"
              >
                <Camera size={16} />
              </button>
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-semibold text-slate-900">{name}</h1>
              <p className="text-base text-slate-700">{talent.title || "Add a job title"}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${availability.dot}`} />
                  {availability.label}
                </span>
                {talent.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={16} className="text-slate-500" /> {talent.location}
                  </span>
                )}
                {talent.remote_preference && <span>Open to remote</span>}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 sm:self-start">
              <button
                onClick={() => setEditOpen(true)}
                className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90"
              >
                <PencilSimple size={16} /> Edit profile
              </button>
            </div>
          </div>

          {/* Strength */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-slate-800">Profile strength</span>
              <span className="tabular-nums text-slate-600">{strength}%</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${strength === 100 ? "bg-emerald-500" : "bg-primary"}`}
                style={{ width: `${strength}%` }}
              />
            </div>
            {missing.length > 0 ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-sm text-slate-600">To get better matches:</span>
                {missing.map((m) => (
                  <button
                    key={m.label}
                    onClick={() => (m.photo ? setAvatarOpen(true) : setEditOpen(true))}
                    className="h-7 px-2.5 rounded-md border border-dashed border-slate-300 text-sm text-slate-700 hover:border-primary hover:text-primary"
                  >
                    + {m.label}
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-emerald-700">Your profile is complete.</p>
            )}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
          <main className="space-y-6 min-w-0">
            <section className={`${card} p-6`}>
              <h2 className="text-base font-semibold text-slate-900 mb-3">About</h2>
              {talent.bio ? (
                <p className="text-[15px] leading-7 text-slate-700 whitespace-pre-wrap break-words">{talent.bio}</p>
              ) : (
                <p className="text-sm text-slate-500">
                  No bio yet.{" "}
                  <button onClick={() => setEditOpen(true)} className="text-primary font-medium hover:underline">
                    Write one
                  </button>
                </p>
              )}
            </section>

            <section className={`${card} p-6`}>
              <div className="flex items-baseline justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900">Skills</h2>
                <button onClick={() => setEditOpen(true)} className="text-sm font-medium text-primary hover:underline">
                  Edit skills
                </button>
              </div>
              {talentSkills.length ? (
                <TalentSkillsList skills={talentSkills} />
              ) : (
                <p className="text-sm text-slate-500">Add skills so we can match you with the right jobs.</p>
              )}
            </section>

            {(education.length > 0 || certifications.length > 0) && (
              <section className={`${card} p-6`}>
                <h2 className="text-base font-semibold text-slate-900 mb-4">Education & certifications</h2>
                <ul className="space-y-4">
                  {education.map((e, i) => (
                    <li key={`e${i}`} className="flex gap-3">
                      <span className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center flex-shrink-0">
                        <GraduationCap size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900">{e.degree || "Degree"}</p>
                        <p className="text-sm text-slate-600">{[e.institution, e.year].filter(Boolean).join(" · ")}</p>
                        {e.description && <p className="text-sm text-slate-600 mt-1">{e.description}</p>}
                      </div>
                    </li>
                  ))}
                  {certifications.map((c, i) => (
                    <li key={`c${i}`} className="flex gap-3">
                      <span className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center flex-shrink-0">
                        <Certificate size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900">
                          {c.url ? (
                            <a href={c.url} target="_blank" rel="noopener noreferrer" className="hover:text-primary hover:underline">
                              {c.name || "Certification"}
                            </a>
                          ) : (
                            c.name || "Certification"
                          )}
                        </p>
                        <p className="text-sm text-slate-600">{[c.issuer, c.year].filter(Boolean).join(" · ")}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </main>

          <aside className="space-y-4 lg:sticky lg:top-20">
            <section className={`${card} px-5 py-3`}>
              <h2 className="text-sm font-medium text-slate-600 py-1">Details</h2>
              <dl className="divide-y divide-slate-100">
                <Row label="Experience">{pretty(talent.experience_level) || "—"}</Row>
                <Row label="Years">{talent.years_of_experience ?? "—"}</Row>
                <Row label="Location">{talent.location || "—"}</Row>
                <Row label="Remote">{talent.remote_preference ? "Yes" : "No"}</Row>
                {talent.timezone && <Row label="Timezone">{talent.timezone}</Row>}
                {talent.work_authorization && <Row label="Work authorization">{talent.work_authorization}</Row>}
                {talent.languages?.length > 0 && <Row label="Languages">{talent.languages.join(", ")}</Row>}
                <Row label="Member since">{longDate(talent.created_at)}</Row>
              </dl>
            </section>

            <section className={`${card} px-5 py-3`}>
              <h2 className="text-sm font-medium text-slate-600 py-1">Pay expectations</h2>
              <dl className="divide-y divide-slate-100">
                <Row label="Salary">{salary || "Not set"}</Row>
                {hourly && <Row label="Hourly">{hourly}</Row>}
              </dl>
            </section>

            <section className={`${card} p-5`}>
              <h2 className="text-sm font-medium text-slate-600 mb-3">Links</h2>
              {links.length ? (
                <div className="grid grid-cols-2 gap-2">
                  {links.map((l) => {
                    const Icon = l.icon;
                    return (
                      <a
                        key={l.label}
                        href={l.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 h-9 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 hover:border-slate-400"
                      >
                        <Icon size={16} /> {l.label}
                      </a>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No links yet.</p>
              )}
            </section>
          </aside>
        </div>
      </div>

      <TalentProfileUpdateModal isOpen={editOpen} onClose={() => setEditOpen(false)} onUpdate={onUpdated} />
      {avatarOpen && (
        <AvatarSelector
          currentAvatar={profile?.avatar_url || undefined}
          userName={name}
          onAvatarSelect={onAvatar}
          onClose={() => setAvatarOpen(false)}
        />
      )}
    </div>
  );
}
