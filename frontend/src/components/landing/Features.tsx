import {
  ArrowRight,
  Brain,
  Briefcase,
  Buildings,
  ChartLineUp,
  Check,
  Funnel,
  Kanban,
  MagnifyingGlass,
  Star,
  UserCircle,
} from "@phosphor-icons/react";
import { motion } from "framer-motion";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import type { OpenAuth } from "./Hero";

/*
 * Color System v2 (docs/design/DESIGN.md). No gradients, blobs or tinted
 * shadows. Pine is reserved for "this is a match / a main skill".
 */

const reveal = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.5 },
};

function Eyebrow({ children }: { children: string }) {
  return <p className="text-sm font-semibold text-blue-600">{children}</p>;
}

/* ---------------- How it works ---------------- */
const FLOWS = {
  talent: {
    label: "For talents",
    icon: UserCircle,
    steps: [
      { title: "Build your profile", text: "Add your skills, level and years. Star the ones you're best at." },
      { title: "See your matches", text: "Every job shows a match score and the reasons behind it." },
      { title: "Apply and follow along", text: "Track each application from New to Interview to Offer." },
    ],
  },
  company: {
    label: "For companies",
    icon: Buildings,
    steps: [
      { title: "Post a job", text: "Describe the role and the skills it needs. Takes a few minutes." },
      { title: "Get ranked matches", text: "Talents are scored against your job so the best fits come first." },
      { title: "Move candidates forward", text: "Review, interview and send offers from one clear pipeline." },
    ],
  },
} as const;

function HowItWorks() {
  const [side, setSide] = useState<keyof typeof FLOWS>("talent");
  const flow = FLOWS[side];
  return (
    <section className="py-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div {...reveal} className="text-center max-w-2xl mx-auto">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-ink-900">Three steps. No guesswork.</h2>
          <p className="mt-4 text-lg text-ink-700">Whether you're looking for work or hiring, the path is short and clear.</p>
        </motion.div>

        <div className="mt-10 flex justify-center">
          <div role="tablist" className="inline-flex p-1 rounded-lg bg-sunken">
            {(Object.keys(FLOWS) as (keyof typeof FLOWS)[]).map((k) => {
              const on = side === k;
              const Icon = FLOWS[k].icon;
              return (
                <button
                  key={k}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setSide(k)}
                  className={`relative inline-flex items-center gap-2 h-10 px-5 rounded-md text-sm font-semibold transition-colors ${
                    on ? "text-ink-900" : "text-ink-500 hover:text-ink-900"
                  }`}
                >
                  {on && <motion.span layoutId="flow-pill" className="absolute inset-0 rounded-md bg-white elev-1" />}
                  <span className="relative inline-flex items-center gap-2">
                    <Icon size={18} /> {FLOWS[k].label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          <div className="hidden md:block absolute top-6 left-[16%] right-[16%] border-t border-dashed border-blue-200" aria-hidden />
          {flow.steps.map((s, i) => (
            <motion.div
              key={`${side}-${i}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="relative text-center px-4"
            >
              <div className="relative mx-auto w-12 h-12 rounded-lg bg-white border border-blue-200 elev-1 flex items-center justify-center text-base font-semibold text-blue-600 tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </div>
              <h3 className="mt-5 text-lg font-semibold text-ink-900">{s.title}</h3>
              <p className="mt-2 text-ink-700 leading-relaxed">{s.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Feature bento ---------------- */
function IconTile({ icon: Icon }: { icon: typeof Brain }) {
  return (
    <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
      <Icon size={20} />
    </div>
  );
}

function FeatureGrid() {
  return (
    <section className="py-24 bg-sunken/60 border-y border-line">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div {...reveal} className="max-w-2xl">
          <Eyebrow>Why TalentBrains</Eyebrow>
          <h2 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-ink-900">Everything you need to match and hire.</h2>
          <p className="mt-4 text-lg text-ink-700">Built around skills, not keyword guessing. Clear for talents, fast for companies.</p>
        </motion.div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-6 gap-4">
          {/* Big: match explained */}
          <motion.div {...reveal} className="md:col-span-4 rounded-xl bg-white border border-line p-7">
            <IconTile icon={Brain} />
            <h3 className="mt-5 text-xl font-semibold text-ink-900">Match scores that explain themselves</h3>
            <p className="mt-2 text-ink-700 max-w-md">
              Each score is built from skills, level, years of experience and work preferences, and you can see every piece of it.
            </p>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  ["Skills", 95],
                  ["Experience", 88],
                  ["Preferences", 80],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="rounded-lg border border-line bg-paper p-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-ink-500">{k}</span>
                    <span className="font-semibold text-ink-900 tabular-nums">{v}%</span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-sunken overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-blue-600"
                      initial={{ width: 0 }}
                      whileInView={{ width: `${v}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 1, delay: 0.2 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Main skills: the one solid-blue block in the grid (flat, no gradient) */}
          <motion.div {...reveal} className="md:col-span-2 rounded-xl bg-blue-600 text-white p-7">
            <div className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center">
              <Star size={20} weight="fill" />
            </div>
            <h3 className="mt-5 text-xl font-semibold text-white">Your best skills count more</h3>
            <p className="mt-2 text-blue-100">Star your main skills and matching gives them extra weight.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["React", "Python", "Figma", "SQL"].map((s, i) =>
                i < 2 ? (
                  <span key={s} className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-white text-blue-700 text-sm font-medium">
                    <Star size={12} weight="fill" /> {s}
                  </span>
                ) : (
                  <span key={s} className="inline-flex items-center h-7 px-2.5 rounded-md bg-white/10 border border-white/20 text-sm">
                    {s}
                  </span>
                ),
              )}
            </div>
          </motion.div>

          {[
            { icon: Kanban, title: "A pipeline that stays tidy", text: "New, Reviewed, Interview, Offer. Only the next sensible step is offered, so nobody gets moved twice." },
            { icon: ChartLineUp, title: "Real analytics", text: "Applications, hires and your top jobs, from your actual data." },
            { icon: Funnel, title: "Search and filters", text: "Find jobs or people by skill, level, job type and workplace." },
          ].map((f) => (
            <motion.div key={f.title} {...reveal} className="md:col-span-2 rounded-xl bg-white border border-line p-7">
              <IconTile icon={f.icon} />
              <h3 className="mt-5 text-xl font-semibold text-ink-900">{f.title}</h3>
              <p className="mt-2 text-ink-700">{f.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Final CTA + footer ---------------- */
function FinalCta({ onOpenAuth }: { onOpenAuth: OpenAuth }) {
  const { isAuthenticated } = useAuth();
  return (
    <section className="py-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          {...reveal}
          className="rounded-xl bg-ink-950 bg-[radial-gradient(50%_60%_at_50%_0%,rgb(37_99_235/0.35),transparent_75%)] px-6 py-16 sm:px-16 text-center"
        >
          <p className="text-sm font-semibold text-blue-300">Ready when you are</p>
          <h2 className="mt-4 text-3xl sm:text-5xl font-semibold tracking-tight text-white">Your next match is waiting.</h2>
          <p className="mt-4 text-lg text-[#EDEBE6]/75 max-w-xl mx-auto">Create a profile or post a job in minutes, and let skills do the talking.</p>
          <div className="mt-9 flex flex-col sm:flex-row gap-3 justify-center">
            {isAuthenticated ? (
              <Link to="/dashboard" className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-white text-ink-900 font-semibold hover:bg-paper transition-colors">
                Go to dashboard <ArrowRight size={18} />
              </Link>
            ) : (
              <>
                <button
                  onClick={() => onOpenAuth("signup", "talent")}
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-white text-ink-900 font-semibold hover:bg-paper transition-colors"
                >
                  <MagnifyingGlass size={18} /> Find a job
                </button>
                <button
                  onClick={() => onOpenAuth("signup", "company")}
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-blue-600 text-white font-semibold shadow-[inset_0_1px_0_rgb(255_255_255/0.15)] hover:bg-blue-500 transition-colors"
                >
                  <Briefcase size={18} /> Start hiring
                </button>
              </>
            )}
          </div>
          <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-ink-400">
            {["Talents and companies", "Skill-based matching", "Clear hiring steps"].map((t) => (
              <li key={t} className="inline-flex items-center gap-1.5">
                <Check size={14} weight="bold" className="text-pine-300" /> {t}
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </section>
  );
}

function Footer({ onOpenAuth }: { onOpenAuth: OpenAuth }) {
  return (
    <footer className="border-t border-line">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <Brain size={18} className="text-white" />
          </span>
          <span className="font-semibold text-ink-900">
            Talent<span className="text-blue-600">Brains</span>
          </span>
        </div>
        <div className="flex items-center gap-6 text-sm text-ink-500">
          <button onClick={() => onOpenAuth("signin")} className="hover:text-ink-900">
            Sign in
          </button>
          <button onClick={() => onOpenAuth("signup")} className="hover:text-ink-900">
            Create account
          </button>
          <span>© {new Date().getFullYear()} TalentBrains</span>
        </div>
      </div>
    </footer>
  );
}

export default function Features({ onOpenAuth }: { onOpenAuth: OpenAuth }) {
  return (
    <>
      <HowItWorks />
      <FeatureGrid />
      <FinalCta onOpenAuth={onOpenAuth} />
      <Footer onOpenAuth={onOpenAuth} />
    </>
  );
}
