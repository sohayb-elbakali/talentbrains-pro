import {
  ArrowSquareOut,
  Buildings,
  Camera,
  FacebookLogo,
  Globe,
  LinkedinLogo,
  MapPin,
  PencilSimple,
  TwitterLogo,
  Users,
} from "@phosphor-icons/react";
import { useState, type ElementType, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { notify } from "../../utils/notify";
import AvatarSelector from "../../components/ui/AvatarSelector";
import CompanyProfileUpdateModal from "../../components/company/CompanyProfileUpdateModal";
import CompanyLogo from "../../components/profile/CompanyLogo";
import { useAuth, useUserData } from "../../hooks/useAuth";
import { db } from "../../lib/supabase/index";
import { longDate } from "../../lib/jobFormat";

const card = "bg-white rounded-xl border border-slate-300 shadow-sm";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2.5 text-sm">
      <dt className="text-slate-600">{label}</dt>
      <dd className="text-slate-900 text-right min-w-0 break-words">{children}</dd>
    </div>
  );
}

function Chips({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <p className="text-sm text-slate-500">{empty}</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((t) => (
        <span key={t} className="inline-flex items-center h-8 px-3 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-800">
          {t}
        </span>
      ))}
    </div>
  );
}

const hostname = (url: string) => {
  try {
    return new URL(url.startsWith("http") ? url : `https://${url}`).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

export default function CompanyProfilePage() {
  const { user } = useAuth();
  const { data, isLoading, error, refetch } = useUserData(user?.id);
  const [editOpen, setEditOpen] = useState(false);
  const [logoOpen, setLogoOpen] = useState(false);

  const company: any = data?.company;
  const profile: any = data?.profile;

  const onUpdated = async () => {
    setEditOpen(false);
    await refetch();
  };

  const onLogo = async (avatarUrl: string) => {
    if (!user?.id) return;
    const { error } = await db.updateProfile(user.id, { avatar_url: avatarUrl });
    if (error) return notify.showError("Couldn't update the logo");
    await refetch();
    notify.showSuccess("Logo updated");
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
          <h2 className="text-lg font-semibold text-slate-900">Couldn't load your company profile</h2>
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

  if (!company) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
          <span className="mx-auto w-14 h-14 rounded-xl bg-blue-50 text-primary flex items-center justify-center mb-4">
            <Buildings size={28} />
          </span>
          <h1 className="text-2xl font-semibold text-slate-900">Set up your company profile</h1>
          <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
            Talents see this next to every job you post. A complete profile gets more applicants.
          </p>
          <button
            onClick={() => setEditOpen(true)}
            className="mt-6 h-10 px-5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90"
          >
            Complete company profile
          </button>
        </div>
        <CompanyProfileUpdateModal isOpen={editOpen} onClose={() => setEditOpen(false)} onUpdate={onUpdated} />
      </div>
    );
  }

  // Two names: companies.name is the public company name;
  // profiles.full_name is the person who manages this account.
  const companyName = company.name || "Your company";
  const managerName = profile?.full_name;

  const social = (company.social_links || {}) as Record<string, string>;
  const links = [
    company.website && { href: company.website, label: hostname(company.website), icon: Globe },
    social.linkedin && { href: social.linkedin, label: "LinkedIn", icon: LinkedinLogo },
    social.twitter && { href: social.twitter, label: "Twitter / X", icon: TwitterLogo },
    social.facebook && { href: social.facebook, label: "Facebook", icon: FacebookLogo },
    social.website && social.website !== company.website && { href: social.website, label: hostname(social.website), icon: Globe },
  ].filter(Boolean) as { href: string; label: string; icon: ElementType }[];

  const checklist = [
    { done: !!profile?.avatar_url, label: "Upload a logo", logo: true },
    { done: (company.description || "").trim().length >= 50, label: "Describe the company" },
    { done: !!company.industry, label: "Add your industry" },
    { done: !!company.location, label: "Add a location" },
    { done: !!company.website, label: "Add your website" },
    { done: (company.benefits || []).length > 0, label: "List benefits" },
  ];
  const strength = Math.round((checklist.filter((c) => c.done).length / checklist.length) * 100);
  const missing = checklist.filter((c) => !c.done);

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {/* Header */}
        <section className={`${card} p-6 mb-6`}>
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="relative w-20 h-20 flex-shrink-0">
              <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 bg-white">
                <CompanyLogo avatarUrl={profile?.avatar_url} companyName={companyName} size="xl" className="w-full h-full" />
              </div>
              <button
                onClick={() => setLogoOpen(true)}
                aria-label="Change logo"
                title="Change logo"
                className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-white border border-slate-300 shadow-sm text-slate-700 flex items-center justify-center hover:bg-slate-50"
              >
                <Camera size={16} />
              </button>
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-semibold text-slate-900">{companyName}</h1>
              {company.tagline && <p className="text-base text-slate-700">{company.tagline}</p>}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2 text-sm text-slate-600">
                {company.industry && (
                  <span className="inline-flex items-center gap-1.5">
                    <Buildings size={16} className="text-slate-500" /> {company.industry}
                  </span>
                )}
                {company.company_size && (
                  <span className="inline-flex items-center gap-1.5">
                    <Users size={16} className="text-slate-500" /> {company.company_size} employees
                  </span>
                )}
                {company.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={16} className="text-slate-500" /> {company.location}
                  </span>
                )}
                {company.website && (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    {hostname(company.website)} <ArrowSquareOut size={12} />
                  </a>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 sm:self-start">
              <Link
                to="/company/jobs"
                className="inline-flex items-center h-9 px-3.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Your jobs
              </Link>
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
                <span className="text-sm text-slate-600">To attract more applicants:</span>
                {missing.map((m) => (
                  <button
                    key={m.label}
                    onClick={() => (m.logo ? setLogoOpen(true) : setEditOpen(true))}
                    className="h-7 px-2.5 rounded-md border border-dashed border-slate-300 text-sm text-slate-700 hover:border-primary hover:text-primary"
                  >
                    + {m.label}
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-emerald-700">Your company profile is complete.</p>
            )}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
          <main className="space-y-6 min-w-0">
            <section className={`${card} p-6`}>
              <h2 className="text-base font-semibold text-slate-900 mb-3">About {companyName}</h2>
              {company.description ? (
                <p className="text-[15px] leading-7 text-slate-700 whitespace-pre-wrap break-words">{company.description}</p>
              ) : (
                <p className="text-sm text-slate-500">
                  No description yet.{" "}
                  <button onClick={() => setEditOpen(true)} className="text-primary font-medium hover:underline">
                    Tell talents about your company
                  </button>
                </p>
              )}
            </section>

            <section className={`${card} p-6 grid grid-cols-1 md:grid-cols-2 gap-6`}>
              <div>
                <h2 className="text-base font-semibold text-slate-900 mb-3">Culture</h2>
                <Chips items={company.culture_values || []} empty="No values added yet." />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 mb-3">Benefits</h2>
                <Chips items={company.benefits || []} empty="No benefits listed yet." />
              </div>
            </section>
          </main>

          <aside className="space-y-4 lg:sticky lg:top-20">
            <section className={`${card} px-5 py-3`}>
              <h2 className="text-sm font-medium text-slate-600 py-1">Details</h2>
              <dl className="divide-y divide-slate-100">
                <Row label="Industry">{company.industry || "—"}</Row>
                <Row label="Size">{company.company_size ? `${company.company_size} employees` : "—"}</Row>
                <Row label="Founded">{company.founded_year || "—"}</Row>
                <Row label="Location">{company.location || "—"}</Row>
              </dl>
            </section>

            <section className={`${card} p-5`}>
              <h2 className="text-sm font-medium text-slate-600 mb-3">Links</h2>
              {links.length ? (
                <div className="space-y-2">
                  {links.map((l) => {
                    const Icon = l.icon;
                    return (
                      <a
                        key={l.href}
                        href={l.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 hover:border-slate-400 min-w-0"
                      >
                        <Icon size={16} className="text-slate-500 flex-shrink-0" />
                        <span className="truncate">{l.label}</span>
                        <ArrowSquareOut size={12} className="ml-auto text-slate-400 flex-shrink-0" />
                      </a>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No links yet.</p>
              )}
            </section>

            <section className={`${card} px-5 py-3`}>
              <h2 className="text-sm font-medium text-slate-600 py-1">Account</h2>
              <dl className="divide-y divide-slate-100">
                {managerName && <Row label="Managed by">{managerName}</Row>}
                <Row label="Status">
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${company.is_verified ? "bg-emerald-500" : "bg-slate-400"}`} />
                    {company.is_verified ? "Verified" : "Not verified yet"}
                  </span>
                </Row>
                <Row label="Member since">{longDate(company.created_at)}</Row>
              </dl>
              <Link to="/settings#account" className="block pt-2 pb-1 text-sm font-medium text-primary hover:underline">
                Account settings
              </Link>
            </section>
          </aside>
        </div>
      </div>

      <CompanyProfileUpdateModal isOpen={editOpen} onClose={() => setEditOpen(false)} onUpdate={onUpdated} />
      {logoOpen && (
        <AvatarSelector
          currentAvatar={profile?.avatar_url || undefined}
          userName={companyName}
          onAvatarSelect={onLogo}
          onClose={() => setLogoOpen(false)}
          isCompany={true}
        />
      )}
    </div>
  );
}
