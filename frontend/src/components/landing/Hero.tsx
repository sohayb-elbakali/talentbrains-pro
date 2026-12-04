import { ArrowRight, Briefcase, Buildings, CheckCircle, MapPin, Sparkle } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

export type OpenAuth = (mode: "signin" | "signup", role?: "talent" | "company") => void;

const float = (delay: number, reduce: boolean | null) =>
  reduce ? {} : { animate: { y: [0, -8, 0] }, transition: { duration: 6, repeat: Infinity, ease: "easeInOut" as const, delay } };

function MatchRing({ value }: { value: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative w-16 h-16 flex-shrink-0">
      <svg viewBox="0 0 64 64" className="w-16 h-16 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" className="stroke-slate-100" />
        <motion.circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          className="stroke-emerald-500"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value / 100) }}
          transition={{ duration: 1.4, ease: "easeOut", delay: 0.4 }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-base font-bold text-slate-900 tabular-nums">{value}%</span>
    </div>
  );
}

function ProductPreview() {
  const reduce = useReducedMotion();
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      {/* glow behind */}
      <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-tr from-blue-500/20 via-blue-400/10 to-emerald-400/20 blur-2xl" aria-hidden />

      {/* Main match card */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15 }}
        className="relative rounded-2xl border border-slate-200 bg-white/95 backdrop-blur shadow-[0_20px_60px_-15px_rgba(15,23,42,0.25)] p-6"
      >
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center flex-shrink-0">
            <Buildings size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold text-slate-900">Senior Frontend Developer</p>
            <p className="text-sm text-slate-600 flex items-center gap-1.5 mt-0.5">
              Northwind Labs <span className="text-slate-300">·</span> <MapPin size={14} /> Remote-friendly
            </p>
          </div>
          <MatchRing value={92} />
        </div>

        <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2.5">Why it's a match</p>
          <ul className="space-y-2">
            {[
              ["React", "Expert · 5 yrs"],
              ["TypeScript", "Advanced · 4 yrs"],
              ["Experience", "5 yrs (3 required)"],
            ].map(([k, v], i) => (
              <motion.li
                key={k}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.7 + i * 0.15 }}
                className="flex items-center gap-2 text-sm"
              >
                <CheckCircle size={16} weight="fill" className="text-emerald-500 flex-shrink-0" />
                <span className="font-medium text-slate-800">{k}</span>
                <span className="text-slate-500 ml-auto">{v}</span>
              </motion.li>
            ))}
          </ul>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {["React", "TypeScript", "Next.js", "Tailwind", "Testing"].map((s) => (
            <span key={s} className="h-7 px-2.5 inline-flex items-center rounded-md bg-blue-50 text-blue-700 text-xs font-medium border border-blue-100">
              {s}
            </span>
          ))}
        </div>
      </motion.div>

      {/* Floating: applicant */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.9 }}
        className="absolute -top-6 -right-3 sm:-right-8 hidden sm:block"
      >
        <motion.div {...float(0, reduce)} className="rounded-xl border border-slate-200 bg-white shadow-lg px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-white text-sm font-semibold flex items-center justify-center">SM</div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Sara M. applied</p>
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600" /> Moved to Interview
            </p>
          </div>
        </motion.div>
      </motion.div>

      {/* Floating: pipeline */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 1.1 }}
        className="absolute -bottom-10 -left-3 sm:-left-10 hidden sm:block"
      >
        <motion.div {...float(1.5, reduce)} className="rounded-xl border border-slate-200 bg-white shadow-lg p-4 w-52">
          <p className="text-xs font-semibold text-slate-900 mb-2.5">Hiring pipeline</p>
          {(
            [
              ["New", 80, "bg-slate-400"],
              ["Interview", 45, "bg-blue-600"],
              ["Offer", 20, "bg-emerald-500"],
            ] as const
          ).map(([label, w, color], i) => (
            <div key={label} className="mb-2 last:mb-0">
              <p className="text-[11px] text-slate-500 mb-1">{label}</p>
              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <motion.div
                  className={`h-full rounded-full ${color}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${w}%` }}
                  transition={{ duration: 1, delay: 1.2 + i * 0.15 }}
                />
              </div>
            </div>
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
}

export default function Hero({ onOpenAuth }: { onOpenAuth: OpenAuth }) {
  const { isAuthenticated } = useAuth();

  return (
    <section className="relative isolate overflow-hidden">
      {/* Background: dotted grid + soft color glows */}
      <div
        className="absolute inset-0 -z-10 opacity-70 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
        style={{ backgroundImage: "radial-gradient(rgb(148 163 184 / 0.35) 1px, transparent 1px)", backgroundSize: "22px 22px" }}
        aria-hidden
      />
      <div className="absolute -top-40 -left-32 w-[34rem] h-[34rem] rounded-full bg-blue-400/20 blur-3xl -z-10" aria-hidden />
      <div className="absolute top-20 -right-40 w-[30rem] h-[30rem] rounded-full bg-emerald-300/20 blur-3xl -z-10" aria-hidden />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 pb-24 sm:pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-16 lg:gap-12 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <span className="inline-flex items-center gap-2 h-8 pl-1.5 pr-3 rounded-full border border-blue-200 bg-white/80 backdrop-blur text-sm font-medium text-blue-700 shadow-sm">
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center">
                <Sparkle size={12} weight="fill" />
              </span>
              Skill-based matching
            </span>

            <h1 className="mt-6 text-[2.6rem] leading-[1.08] sm:text-6xl lg:text-[4rem] font-bold tracking-tight text-slate-900">
              Find the people
              <br />
              <span className="bg-gradient-to-r from-blue-600 via-blue-500 to-emerald-500 bg-clip-text text-transparent pb-1">
                who fit the job.
              </span>
            </h1>

            <p className="mt-6 text-lg sm:text-xl text-slate-600 max-w-xl leading-relaxed">
              TalentBrains matches talents and companies on real skills, experience and the way they like to work, and shows
              exactly why each match makes sense.
            </p>

            <div className="mt-9 flex flex-col sm:flex-row gap-3">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="group inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-blue-600 text-white font-semibold shadow-lg shadow-blue-600/25 hover:bg-blue-700 transition-colors"
                >
                  Go to dashboard <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
              ) : (
                <>
                  <button
                    onClick={() => onOpenAuth("signup", "talent")}
                    className="group inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-blue-600 text-white font-semibold shadow-lg shadow-blue-600/25 hover:bg-blue-700 transition-colors"
                  >
                    <Briefcase size={18} /> I'm looking for a job
                    <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
                  </button>
                  <button
                    onClick={() => onOpenAuth("signup", "company")}
                    className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-white text-slate-900 font-semibold border border-slate-300 shadow-sm hover:border-slate-400 hover:bg-slate-50 transition-colors"
                  >
                    <Buildings size={18} /> I'm hiring
                  </button>
                </>
              )}
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              {["Match scores you can understand", "Simple hiring pipeline", "Set up in minutes"].map((t) => (
                <li key={t} className="inline-flex items-center gap-1.5">
                  <CheckCircle size={16} weight="fill" className="text-emerald-500" /> {t}
                </li>
              ))}
            </ul>
          </motion.div>

          <ProductPreview />
        </div>
      </div>
    </section>
  );
}
