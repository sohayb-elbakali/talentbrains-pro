import {
  ArrowRight,
  Brain,
  Briefcase,
  Buildings,
  ChartLineUp,
  CheckCircle,
  Funnel,
  Kanban,
  Lightning,
  MagnifyingGlass,
  Star,
  UserCircle,
} from "@phosphor-icons/react";
import { motion } from "framer-motion";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import type { OpenAuth } from "./Hero";

const reveal = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.5 },
};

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
    <section className="py-24 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div {...reveal} className="text-center max-w-2xl mx-auto">
          <p className="text-sm font-semibold text-blue-600">How it works</p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">Three steps. No guesswork.</h2>
          <p className="mt-4 text-lg text-slate-600">Whether you're looking for work or hiring, the path is short and clear.</p>
        </motion.div>

        <div className="mt-10 flex justify-center">
          <div role="tablist" className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200">
            {(Object.keys(FLOWS) as (keyof typeof FLOWS)[]).map((k) => {
              const on = side === k;
              const Icon = FLOWS[k].icon;
              return (
                <button
                  key={k}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setSide(k)}
                  className={`relative inline-flex items-center gap-2 h-10 px-5 rounded-lg text-sm font-semibold transition-colors ${
                    on ? "text-slate-900" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {on && <motion.span layoutId="flow-pill" className="absolute inset-0 rounded-lg bg-white shadow-sm border border-slate-200" />}
                  <span className="relative inline-flex items-center gap-2">
                    <Icon size={18} /> {FLOWS[k].label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          <div className="hidden md:block absolute top-7 left-[16%] right-[16%] h-px bg-gradient-to-r from-blue-200 via-blue-300 to-emerald-200" aria-hidden />
          {flow.steps.map((s, i) => (
            <motion.div
              key={`${side}-${i}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="relative text-center px-4"
            >
              <div className="relative mx-auto w-14 h-14 rounded-2xl bg-white border border-slate-200 shadow-md flex items-center justify-center text-lg font-bold text-blue-600">
                {i + 1}
              </div>
              <h3 className="mt-5 text-lg font-semibold text-slate-900">{s.title}</h3>
              <p className="mt-2 text-slate-600 leading-relaxed">{s.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Feature bento ---------------- */
function FeatureGrid() {
  return (
    <section className="py-24 bg-slate-50 border-y border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div {...reveal} className="max-w-2xl">
          <p className="text-sm font-semibold text-blue-600">Why TalentBrains</p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">Everything you need to match and hire.</h2>
          <p className="mt-4 text-lg text-slate-600">Built around skills, not keyword guessing. Clear for talents, fast for companies.</p>
        </motion.div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-6 gap-5">
          {/* Big: match explained */}
          <motion.div {...reveal} className="md:col-span-4 rounded-2xl bg-white border border-slate-200 shadow-sm p-7 overflow-hidden relative">
            <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <Brain size={22} />
            </div>
            <h3 className="mt-5 text-xl font-semibold text-slate-900">Match scores that explain themselves</h3>
            <p className="mt-2 text-slate-600 max-w-md">
              Each score is built from skills, level, years of experience and work preferences, and you can see every piece of it.
            </p>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                ["Skills", 95, "bg-blue-600"],
                ["Experience", 88, "bg-blue-400"],
                ["Preferences", 80, "bg-emerald-500"],
              ].map(([k, v, c]) => (
                <div key={k as string} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">{k}</span>
                    <span className="font-semibold text-slate-900 tabular-nums">{v}%</span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full ${c}`}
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

          {/* Main skills */}
          <motion.div {...reveal} className="md:col-span-2 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-800 text-white shadow-sm p-7 relative overflow-hidden">
            <div className="absolute -right-10 -bottom-10 w-40 h-40 rounded-full bg-white/10 blur-2xl" aria-hidden />
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
              <Star size={22} weight="fill" />
            </div>
            <h3 className="mt-5 text-xl font-semibold">Your best skills count more</h3>
            <p className="mt-2 text-blue-100">Star your main skills and matching gives them extra weight.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["React", "Python", "Figma", "SQL"].map((s, i) => (
                <span key={s} className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-white/15 border border-white/20 text-sm">
                  {i < 2 && <Star size={12} weight="fill" />} {s}
                </span>
              ))}
            </div>
          </motion.div>

          {/* Pipeline */}
          <motion.div {...reveal} className="md:col-span-2 rounded-2xl bg-white border border-slate-200 shadow-sm p-7">
            <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Kanban size={22} />
            </div>
            <h3 className="mt-5 text-xl font-semibold text-slate-900">A pipeline that stays tidy</h3>
            <p className="mt-2 text-slate-600">New, Reviewed, Interview, Offer. Only the next sensible step is offered, so nobody gets moved twice.</p>
          </motion.div>

          {/* Small trio */}
          {[
            { icon: ChartLineUp, title: "Real analytics", text: "Applications, hires and your top jobs, from your actual data." },
            { icon: Funnel, title: "Search and filters", text: "Find jobs or people by skill, level, job type and workplace." },
          ].map((f) => (
            <motion.div key={f.title} {...reveal} className="md:col-span-2 rounded-2xl bg-white border border-slate-200 shadow-sm p-7">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center">
                <f.icon size={22} />
              </div>
              <h3 className="mt-5 text-xl font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-2 text-slate-600">{f.text}</p>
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
    <section className="py-24 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div {...reveal} className="relative isolate overflow-hidden rounded-3xl bg-slate-900 px-6 py-16 sm:px-16 text-center">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[40rem] h-[20rem] rounded-full bg-blue-600/40 blur-3xl -z-10" aria-hidden />
          <div className="absolute -bottom-32 right-0 w-[24rem] h-[16rem] rounded-full bg-emerald-500/25 blur-3xl -z-10" aria-hidden />
          <div
            className="absolute inset-0 -z-10 opacity-20 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
            style={{ backgroundImage: "radial-gradient(rgb(255 255 255 / 0.4) 1px, transparent 1px)", backgroundSize: "20px 20px" }}
            aria-hidden
          />
          <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-white/10 border border-white/15 text-sm text-blue-100">
            <Lightning size={14} weight="fill" /> Ready when you are
          </span>
          <h2 className="mt-5 text-3xl sm:text-5xl font-bold tracking-tight text-white">Your next match is waiting.</h2>
          <p className="mt-4 text-lg text-slate-300 max-w-xl mx-auto">Create a profile or post a job in minutes, and let skills do the talking.</p>
          <div className="mt-9 flex flex-col sm:flex-row gap-3 justify-center">
            {isAuthenticated ? (
              <Link to="/dashboard" className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-white text-slate-900 font-semibold hover:bg-slate-100">
                Go to dashboard <ArrowRight size={18} />
              </Link>
            ) : (
              <>
                <button
                  onClick={() => onOpenAuth("signup", "talent")}
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-white text-slate-900 font-semibold hover:bg-slate-100"
                >
                  <MagnifyingGlass size={18} /> Find a job
                </button>
                <button
                  onClick={() => onOpenAuth("signup", "company")}
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-500 shadow-lg shadow-blue-600/30"
                >
                  <Briefcase size={18} /> Start hiring
                </button>
              </>
            )}
          </div>
          <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-400">
            {["Talents and companies", "Skill-based matching", "Clear hiring steps"].map((t) => (
              <li key={t} className="inline-flex items-center gap-1.5">
                <CheckCircle size={16} weight="fill" className="text-emerald-400" /> {t}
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
    <footer className="border-t border-slate-200 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <Brain size={18} className="text-white" />
          </span>
          <span className="font-semibold text-slate-900">
            Talent<span className="text-blue-600">Brains</span>
          </span>
        </div>
        <div className="flex items-center gap-6 text-sm text-slate-600">
          <button onClick={() => onOpenAuth("signin")} className="hover:text-slate-900">
            Sign in
          </button>
          <button onClick={() => onOpenAuth("signup")} className="hover:text-slate-900">
            Create account
          </button>
          <span className="text-slate-400">© {new Date().getFullYear()} TalentBrains</span>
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
