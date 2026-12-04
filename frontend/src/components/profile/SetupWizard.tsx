import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, CircleNotch } from "@phosphor-icons/react";

export interface WizardStep {
  title: string;
  description: string;
  optional?: boolean;
}

interface SetupWizardProps {
  heading: string;
  subheading: string;
  steps: WizardStep[];
  /** 0-based */
  current: number;
  /** Only completed steps can be clicked. */
  onStepClick: (index: number) => void;
  onBack: () => void;
  onNext: () => void;
  onFinish: () => void;
  saving?: boolean;
  finishLabel?: string;
  children: ReactNode;
}

/** Shared layout for "create your profile": step list on the left, one step's form on the right. */
export default function SetupWizard({
  heading,
  subheading,
  steps,
  current,
  onStepClick,
  onBack,
  onNext,
  onFinish,
  saving = false,
  finishLabel = "Finish",
  children,
}: SetupWizardProps) {
  const step = steps[current];
  const last = current === steps.length - 1;
  const pct = Math.round(((current + 1) / steps.length) * 100);

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-5xl mx-auto">
        <header className="mb-6">
          <h1 className="text-2xl font-semibold text-slate-900">{heading}</h1>
          <p className="text-sm text-slate-600 mt-1">{subheading}</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)] gap-6 items-start">
          {/* Step list */}
          <nav aria-label="Setup steps" className="md:sticky md:top-8">
            {/* Phone: progress bar */}
            <div className="md:hidden mb-2">
              <div className="flex justify-between text-sm mb-1.5">
                <span className="font-medium text-slate-900">{step.title}</span>
                <span className="text-slate-600">
                  Step {current + 1} of {steps.length}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>

            <ol className="hidden md:block space-y-1">
              {steps.map((s, i) => {
                const done = i < current;
                const on = i === current;
                return (
                  <li key={s.title}>
                    <button
                      type="button"
                      disabled={!done}
                      onClick={() => onStepClick(i)}
                      aria-current={on ? "step" : undefined}
                      className={`w-full flex items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                        on ? "bg-white border border-slate-300 shadow-sm" : "border border-transparent"
                      } ${done ? "hover:bg-white cursor-pointer" : "cursor-default"}`}
                    >
                      <span
                        className={`mt-0.5 w-6 h-6 flex-shrink-0 rounded-full flex items-center justify-center text-xs font-semibold ${
                          done
                            ? "bg-primary text-white"
                            : on
                            ? "border-2 border-primary text-primary"
                            : "border border-slate-300 text-slate-500 bg-white"
                        }`}
                      >
                        {done ? <Check size={12} weight="bold" /> : i + 1}
                      </span>
                      <span className="min-w-0">
                        <span className={`block text-sm font-medium ${on || done ? "text-slate-900" : "text-slate-600"}`}>
                          {s.title}
                          {s.optional && <span className="font-normal text-slate-500"> (optional)</span>}
                        </span>
                        <span className="block text-sm text-slate-500 leading-snug">{s.description}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* Current step */}
          <section className="bg-white rounded-xl border border-slate-300 shadow-sm">
            <div className="px-6 pt-5 pb-4 border-b border-slate-200">
              <p className="text-sm text-slate-500">
                Step {current + 1} of {steps.length}
              </p>
              <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
                {step.title}
                {step.optional && <span className="text-sm font-normal text-slate-500"> (optional)</span>}
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">{step.description}</p>
            </div>

            <div className="p-6 space-y-5">{children}</div>

            <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-slate-200">
              {current > 0 ? (
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50"
                >
                  <ArrowLeft size={14} /> Back
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                {step.optional && !last && (
                  <button type="button" onClick={onNext} className="h-9 px-3 text-sm font-medium text-slate-600 hover:text-slate-900">
                    Skip
                  </button>
                )}
                <button
                  type="button"
                  onClick={last ? onFinish : onNext}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 disabled:opacity-60"
                >
                  {saving && <CircleNotch size={14} className="animate-spin" />}
                  {last ? finishLabel : "Continue"}
                  {!last && <ArrowRight size={14} />}
                </button>
              </div>
            </div>
          </section>
        </div>

        <p className="text-sm text-slate-500 mt-6 text-center md:text-left md:pl-[264px]">
          You can change all of this later from your profile.
        </p>
      </div>
    </div>
  );
}

/** Toggle chips for picking a few items from a list (values, benefits…). */
export function ChipToggleGroup({
  options,
  value,
  onChange,
  max,
  label,
}: {
  options: string[];
  value: string[];
  onChange: (v: string[]) => void;
  max?: number;
  label: string;
}) {
  const full = max !== undefined && value.length >= max;
  // Keep previously saved values visible even if they're not in today's list.
  const all = [...options, ...value.filter((v) => !options.includes(v))];
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <p className="text-sm font-medium text-slate-700">{label}</p>
        <p className="text-sm text-slate-500 tabular-nums">
          {value.length}
          {max ? ` of ${max}` : ""} selected
        </p>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {all.map((o) => {
          const on = value.includes(o);
          const blocked = !on && full;
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              disabled={blocked}
              onClick={() => onChange(on ? value.filter((v) => v !== o) : [...value, o])}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full border text-sm transition-colors ${
                on
                  ? "border-primary bg-blue-50 text-primary font-medium"
                  : "border-slate-300 bg-white text-slate-700 hover:border-slate-400 disabled:opacity-40 disabled:cursor-not-allowed"
              }`}
            >
              {on && <Check size={12} weight="bold" />}
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
}
