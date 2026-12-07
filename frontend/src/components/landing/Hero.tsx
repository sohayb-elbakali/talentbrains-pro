import { ArrowRight, Briefcase, Buildings, CheckCircle, MapPin } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

export type OpenAuth = (mode: "signin" | "signup", role?: "talent" | "company") => void;

/*
 * Color System v2 (docs/design/DESIGN.md): paper + ink do the work.
 * Pine appears only where something *is a match*: the ring and the reasons.
 */

const float = (delay: number, reduce: boolean | null) =>
  reduce ? {} : { animate: { y: [0, -6, 0] }, transition: { duration: 7, repeat: Infinity, ease: "easeInOut" as const, delay } };

function MatchRing({ value }: { value: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative w-16 h-16 flex-shrink-0">
      <svg viewBox="0 0 64 64" className="w-16 h-16 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="5" className="stroke-sunken" />
        <motion.circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          className="stroke-pine-600"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value / 100) }}
          transition={{ duration: 1.4, ease: "easeOut", delay: 0.4 }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-base font-semibold text-ink-900 tabular-nums">{value}%</span>
    </div>
  );
}

function ProductPreview() {
  const reduce = useReducedMotion();
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      {/* Blue mat behind the card: gives depth without a blur glow */}
      <div className="absolute -inset-4 sm:-inset-6 rounded-2xl bg-blue-50 border border-blue-100 rotate-[-2deg]" aria-hidden />

      {/* Main match card */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15 }}
        className="relative rounded-xl border border-line bg-white elev-3 p-6"
      >
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-lg bg-ink-900 text-white flex items-center justify-center flex-shrink-0">
            <Buildings size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold text-ink-900">Senior Frontend Developer</p>
            <p className="text-sm text-ink-500 flex items-center gap-1.5 mt-0.5">
              Northwind Labs <span className="text-ink-400">·</span> <MapPin size={14} /> Remote-friendly
            </p>
          </div>
          <MatchRing value={92} />
        </div>

        <div className="mt-5 rounded-lg bg-paper border border-line p-4">
          <p className="meta text-ink-500 mb-2.5">Why it's a match</p>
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
                <CheckCircle size={16} weight="fill" className="text-pine-600 flex-shrink-0" />
                <span className="font-medium text-ink-900">{k}</span>
                <span className="text-ink-500 ml-auto">{v}</span>
              </motion.li>
            ))}
          </ul>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {["React", "TypeScript", "Next.js", "Tailwind", "Testing"].map((s) => (
            <span key={s} className="h-7 px-2.5 inline-flex items-center rounded-md bg-blue-50 text-blue-700 border border-blue-100 text-xs font-medium">
              {s}
            </span>
          ))}
        </div>
      </motion.div>

      {/* Floating: applicant */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.9 }}
        className="absolute -top-6 -right-3 sm:-right-8 hidden sm:block"
      >
        <motion.div {...float(0, reduce)} className="rounded-lg border border-line bg-white elev-2 px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-blue-600 text-white text-sm font-semibold flex items-center justify-center">SM</div>
          <div>
            <p className="text-sm font-semibold text-ink-900">Sara M. applied</p>
            <p className="text-xs text-ink-500 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600" /> Moved to Interview
            </p>
          </div>
        </motion.div>
      </motion.div>

      {/* Floating: pipeline */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 1.1 }}
        className="absolute -bottom-10 -left-3 sm:-left-10 hidden sm:block"
      >
        <motion.div {...float(1.5, reduce)} className="rounded-lg border border-line bg-white elev-2 p-4 w-52">
          <p className="text-xs font-semibold text-ink-900 mb-2.5">Hiring pipeline</p>
          {(
            [
              ["New", 80, "bg-ink-400"],
              ["Interview", 45, "bg-blue-600"],
              ["Offer", 20, "bg-pine-600"],
            ] as const
          ).map(([label, w, color], i) => (
            <div key={label} className="mb-2 last:mb-0">
              <p className="text-[11px] text-ink-500 mb-1">{label}</p>
              <div className="h-1.5 rounded-full bg-sunken overflow-hidden">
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
    <section className="relative isolate overflow-hidden border-b border-line">
      {/* One soft blue light from the top, plus a faint ink grid. No blobs. */}
      <div
        className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,rgb(37_99_235/0.10),transparent_70%)]"
        aria-hidden
      />
      <div
        className="absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_at_top,black_25%,transparent_70%)]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgb(26 25 23 / 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgb(26 25 23 / 0.05) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
        aria-hidden
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 pb-24 sm:pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-16 lg:gap-12 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <span className="inline-flex items-center gap-2 h-7 px-3 rounded-full border border-blue-200 bg-white text-[13px] font-medium text-blue-700">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
              Skill-based matching
            </span>

            <h1 className="mt-6 text-[2.6rem] leading-[1.06] sm:text-6xl lg:text-[4rem] font-semibold tracking-tighter text-ink-900">
              Find the people
              <br />
              <span className="text-blue-600">who fit the job.</span>
            </h1>

            <p className="mt-6 text-lg sm:text-xl text-ink-700 max-w-xl leading-relaxed">
              TalentBrains matches talents and companies on real skills, experience and the way they like to work, and shows
              exactly why each match makes sense.
            </p>

            <div className="mt-9 flex flex-col sm:flex-row gap-3">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="group inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-blue-600 text-white font-semibold shadow-[inset_0_1px_0_rgb(255_255_255/0.15),0_8px_20px_-8px_rgb(37_99_235/0.55)] hover:bg-blue-700 transition-colors"
                >
                  Go to dashboard <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
              ) : (
                <>
                  <button
                    onClick={() => onOpenAuth("signup", "talent")}
                    className="group inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-blue-600 text-white font-semibold shadow-[inset_0_1px_0_rgb(255_255_255/0.15),0_8px_20px_-8px_rgb(37_99_235/0.55)] hover:bg-blue-700 transition-colors"
                  >
                    <Briefcase size={18} /> I'm looking for a job
                    <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
                  </button>
                  <button
                    onClick={() => onOpenAuth("signup", "company")}
                    className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-white text-ink-900 font-semibold border border-line-strong hover:border-ink-400 transition-colors"
                  >
                    <Buildings size={18} /> I'm hiring
                  </button>
                </>
              )}
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-500">
              {["Match scores you can understand", "Simple hiring pipeline", "Set up in minutes"].map((t) => (
                <li key={t} className="inline-flex items-center gap-1.5">
                  <CheckCircle size={16} weight="fill" className="text-pine-600" /> {t}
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
