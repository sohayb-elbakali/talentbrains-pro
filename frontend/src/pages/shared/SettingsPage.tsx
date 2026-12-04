import { Briefcase, CircleNotch, Lock, SignOut, User } from "@phosphor-icons/react";
import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth, useUserData } from "../../hooks/useAuth";
import { db, supabase } from "../../lib/supabase/index";
import { notify } from "../../utils/notify";
import ConfirmationModal from "../../components/ui/ConfirmationModal";
import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, longDate } from "../../lib/jobFormat";

const input =
  "w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-500 hover:border-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:bg-slate-50 disabled:text-slate-500";

function Section({ id, title, description, children }: { id: string; title: string; description: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 bg-white rounded-xl border border-slate-300 shadow-sm">
      <div className="px-6 pt-5 pb-4 border-b border-slate-200">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <p className="text-sm text-slate-600 mt-0.5">{description}</p>
      </div>
      <div className="p-6 space-y-5">{children}</div>
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-slate-800 mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-sm text-slate-500 mt-1.5">{hint}</span>}
    </label>
  );
}

function SaveBar({ dirty, saving, onSave }: { dirty: boolean; saving: boolean; onSave: () => void }) {
  return (
    <div className="flex items-center justify-end gap-3 pt-1">
      {dirty && <span className="text-sm text-slate-500">Unsaved changes</span>}
      <button
        type="button"
        onClick={onSave}
        disabled={!dirty || saving}
        className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {saving && <CircleNotch size={14} className="animate-spin" />}
        Save
      </button>
    </div>
  );
}

function Switch({ checked, onChange, label, text }: { checked: boolean; onChange: (v: boolean) => void; label: string; text: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-slate-800">{label}</p>
        <p className="text-sm text-slate-500">{text}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative flex-shrink-0 w-10 h-6 rounded-full transition-colors ${checked ? "bg-primary" : "bg-slate-300"}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-4" : ""}`} />
      </button>
    </div>
  );
}

/* ---------- Account ---------- */
/**
 * Two different names exist:
 *  - profiles.full_name  → the person (a talent's name, or the person managing a company account)
 *  - companies.name      → the company's public name, shown on jobs and to talents
 */
function AccountSection() {
  const { profile, user, updateProfile } = useAuth();
  const { data: userData } = useUserData(user?.id);
  const queryClient = useQueryClient();
  const isCompany = profile?.role === "company";
  const company = userData?.company;

  const savedPerson = profile?.full_name || "";
  const savedCompany = company?.name || "";
  const [person, setPerson] = useState(savedPerson);
  const [companyName, setCompanyName] = useState(savedCompany);
  const [saving, setSaving] = useState(false);

  useEffect(() => setPerson(savedPerson), [savedPerson]);
  useEffect(() => setCompanyName(savedCompany), [savedCompany]);

  const personDirty = person.trim() !== savedPerson && !!person.trim();
  const companyDirty = isCompany && !!company && companyName.trim() !== savedCompany && !!companyName.trim();

  const save = async () => {
    if (!user) return;
    setSaving(true);
    let ok = true;
    if (personDirty) {
      const res = await updateProfile({ full_name: person.trim() }, { silent: true });
      ok = ok && res.success;
    }
    if (companyDirty) {
      const { error } = await db.updateCompany(user.id, { name: companyName.trim() });
      ok = ok && !error;
      queryClient.invalidateQueries({ queryKey: ["user-data", user.id] });
    }
    setSaving(false);
    if (ok) notify.showSuccess("Account details saved");
    else notify.showError("Couldn't save everything. Please try again.");
  };

  return (
    <Section id="account" title="Account" description="Your basic account details.">
      {isCompany && company && (
        <Field label="Company name" hint="Shown on your job posts and to talents.">
          <input className={input} value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
        </Field>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field
          label={isCompany ? "Your name" : "Full name"}
          hint={isCompany ? "The person managing this account. Not shown on job posts." : "Shown to companies when you apply."}
        >
          <input className={input} value={person} onChange={(e) => setPerson(e.target.value)} />
        </Field>
        <Field label="Email" hint="Used to sign in. It can't be changed here.">
          <input className={input} value={profile?.email || user?.email || ""} disabled />
        </Field>
      </div>
      <p className="text-sm text-slate-500">
        {profile?.role === "company" ? "Company" : "Talent"} account
        {profile?.created_at ? ` · member since ${longDate(profile.created_at)}` : ""}
      </p>
      <SaveBar dirty={personDirty || companyDirty} saving={saving} onSave={save} />
    </Section>
  );
}

/* ---------- Security ---------- */
function SecuritySection() {
  const { signOut } = useAuth();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);

  const tooShort = pw.length > 0 && pw.length < 8;
  const mismatch = pw2.length > 0 && pw !== pw2;
  const ready = pw.length >= 8 && pw === pw2;

  const changePassword = async () => {
    if (!ready) return;
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setSaving(false);
    if (error) return notify.showError(error.message || "Couldn't change your password");
    setPw("");
    setPw2("");
    notify.showSuccess("Password changed");
  };

  const signOutEverywhere = async () => {
    await supabase.auth.signOut({ scope: "global" });
    await signOut();
  };

  return (
    <Section id="security" title="Security" description="Keep your account safe.">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field label="New password" hint={tooShort ? undefined : "At least 8 characters."}>
          <input
            type="password"
            autoComplete="new-password"
            className={input}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
          {tooShort && <span className="block text-sm text-red-600 mt-1.5">Use at least 8 characters.</span>}
        </Field>
        <Field label="Confirm new password">
          <input
            type="password"
            autoComplete="new-password"
            className={input}
            value={pw2}
            onChange={(e) => setPw2(e.target.value)}
          />
          {mismatch && <span className="block text-sm text-red-600 mt-1.5">Passwords don't match.</span>}
        </Field>
      </div>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={changePassword}
          disabled={!ready || saving}
          className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving && <CircleNotch size={14} className="animate-spin" />}
          Change password
        </button>
      </div>

      <div className="pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-800">Sign out on all devices</p>
          <p className="text-sm text-slate-500">Use this if you signed in on a computer that isn't yours.</p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmAll(true)}
          className="inline-flex items-center gap-2 h-9 px-4 rounded-lg border border-red-200 bg-white text-sm font-medium text-red-600 hover:bg-red-50 hover:border-red-300"
        >
          <SignOut size={16} /> Sign out everywhere
        </button>
      </div>

      <ConfirmationModal
        isOpen={confirmAll}
        onClose={() => setConfirmAll(false)}
        onConfirm={signOutEverywhere}
        title="Sign out on all devices?"
        message="You'll be signed out here and on every other device. You'll need to sign in again."
        type="danger"
        confirmText="Sign out everywhere"
        cancelText="Cancel"
      />
    </Section>
  );
}

/* ---------- Company: hiring defaults ---------- */
function HiringDefaultsSection() {
  const { profile, user, updateProfile } = useAuth();
  const saved = (profile as any)?.preferences?.job_defaults || {};
  const initial = {
    employment_type: saved.employment_type || "full_time",
    experience_level: saved.experience_level || "mid",
    remote_allowed: !!saved.remote_allowed,
  };
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setForm(initial), [JSON.stringify(saved)]);

  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  const save = async () => {
    if (!user) return;
    setSaving(true);
    const preferences = { ...((profile as any)?.preferences || {}), job_defaults: form };
    const res = await updateProfile({ preferences }, { silent: true });
    setSaving(false);
    if (!res.success) return notify.showError("Couldn't save your hiring defaults");
    notify.showSuccess("Hiring defaults saved");
  };

  return (
    <Section id="hiring" title="Hiring defaults" description="Pre-filled every time you post a new job. You can still change them per job.">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field label="Job type">
          <select
            className={`${input} cursor-pointer`}
            value={form.employment_type}
            onChange={(e) => setForm({ ...form, employment_type: e.target.value })}
          >
            {EMPLOYMENT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Experience level">
          <select
            className={`${input} cursor-pointer`}
            value={form.experience_level}
            onChange={(e) => setForm({ ...form, experience_level: e.target.value })}
          >
            {EXPERIENCE_LEVELS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Switch
        checked={form.remote_allowed}
        onChange={(v) => setForm({ ...form, remote_allowed: v })}
        label="Remote-friendly by default"
        text="New jobs start as remote-friendly instead of on-site."
      />
      <SaveBar dirty={dirty} saving={saving} onSave={save} />
    </Section>
  );
}

/* ---------- Page ---------- */
const SettingsPage = () => {
  const { profile } = useAuth();
  const isCompany = profile?.role === "company";

  const nav = [
    { id: "account", label: "Account", icon: User },
    ...(isCompany ? [{ id: "hiring", label: "Hiring defaults", icon: Briefcase }] : []),
    { id: "security", label: "Security", icon: Lock },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        <header className="mb-6">
          <h1 className="text-2xl font-semibold text-slate-900">Settings</h1>
          <p className="text-sm text-slate-600 mt-1">Manage your account, security and preferences.</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-[200px_minmax(0,1fr)] gap-6 items-start">
          <nav className="md:sticky md:top-20 flex md:flex-col gap-1 overflow-x-auto" aria-label="Settings sections">
            {nav.map((n) => {
              const Icon = n.icon;
              return (
                <a
                  key={n.id}
                  href={`#${n.id}`}
                  className="flex items-center gap-2 h-9 px-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-white hover:text-slate-900 whitespace-nowrap"
                >
                  <Icon size={16} className="text-slate-500" />
                  {n.label}
                </a>
              );
            })}
          </nav>

          <div className="space-y-6 min-w-0">
            <AccountSection />
            {isCompany && <HiringDefaultsSection />}
            <SecuritySection />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
