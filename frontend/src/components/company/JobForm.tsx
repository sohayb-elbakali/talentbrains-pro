import { zodResolver } from "@hookform/resolvers/zod";
import { Buildings, CaretDown, CircleNotch, Globe, MapPin } from "@phosphor-icons/react";
import React, { useEffect, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import * as z from "zod";
import JobSkillsSelector from "../skills/JobSkillsSelector";
import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS } from "../../lib/jobFormat";

const MIN_DESCRIPTION = 50;

// Empty inputs arrive as "" (or null from the database); treat them as "not set"
// instead of letting z.coerce turn them into 0.
const optionalMoney = z.preprocess(
  (v) => (v === "" || v === null || v === undefined || Number.isNaN(Number(v)) ? undefined : Number(v)),
  z.number().min(0, "Must be a positive number").optional()
);

const jobSchema = z
  .object({
    title: z.string().trim().min(1, "Give the job a title"),
    description: z
      .string()
      .trim()
      .min(MIN_DESCRIPTION, `Write at least ${MIN_DESCRIPTION} characters so talents understand the role`),
    location: z.string().trim().min(1, "Add a city, or the region people can work from"),
    employment_type: z.enum(["full_time", "part_time", "contract", "freelance", "internship"]),
    experience_level: z.preprocess(
      (v) => v ?? "mid",
      z.enum(["entry", "junior", "mid", "senior", "lead", "executive"])
    ),
    remote_allowed: z.preprocess((v) => v === true || v === "true", z.boolean()),
    salary_min: optionalMoney,
    salary_max: optionalMoney,
  })
  .refine((d) => !d.salary_min || !d.salary_max || d.salary_max >= d.salary_min, {
    message: "Maximum must be at least the minimum",
    path: ["salary_max"],
  });

type JobFormData = z.infer<typeof jobSchema>;

interface JobFormProps {
  initialValues?: Partial<JobFormData> & Record<string, any>;
  initialSkills?: any[];
  onSubmit: (data: any) => void | Promise<void>;
  isEditing?: boolean;
}

const DEFAULTS: Partial<JobFormData> = {
  title: "",
  description: "",
  location: "",
  employment_type: "full_time",
  experience_level: "mid",
  remote_allowed: false,
  salary_min: undefined,
  salary_max: undefined,
};

const inputClass = (hasError?: boolean) =>
  `w-full h-10 rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 transition-colors ${
    hasError
      ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
      : "border-slate-300 hover:border-slate-400 focus:border-primary focus:ring-primary/15"
  }`;

function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-800 mb-1.5">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-sm text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-sm text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

/** Settings-style section: title and explanation on the left, fields on the right. */
function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-4 lg:gap-8 py-8 first:pt-0 border-b border-slate-200 last:border-0">
      <div>
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <p className="text-sm text-slate-600 mt-1">{description}</p>
      </div>
      <div className="bg-white rounded-xl border border-slate-300 shadow-sm p-5 sm:p-6 space-y-5">{children}</div>
    </section>
  );
}

const SelectBox = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ children, ...rest }, ref) => (
    <div className="relative">
      <select ref={ref} {...rest} className={`${inputClass()} appearance-none pr-9 cursor-pointer`}>
        {children}
      </select>
      <CaretDown
        size={14}
        weight="bold"
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
      />
    </div>
  )
);
SelectBox.displayName = "SelectBox";

const JobForm: React.FC<JobFormProps> = ({ initialValues, initialSkills, onSubmit, isEditing = false }) => {
  const [skills, setSkills] = useState<any[]>(initialSkills || []);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<JobFormData>({
    // preprocess() widens zod's input type to `unknown`; the resolver still
    // returns the parsed output shape, which is what the form works with.
    resolver: zodResolver(jobSchema) as unknown as Resolver<JobFormData>,
    mode: "onTouched",
    defaultValues: { ...DEFAULTS, ...initialValues } as JobFormData,
  });

  useEffect(() => {
    if (initialValues) reset({ ...DEFAULTS, ...initialValues } as JobFormData);
  }, [initialValues, reset]);

  useEffect(() => {
    if (initialSkills) setSkills(initialSkills);
  }, [initialSkills]);

  const description = watch("description") || "";
  const remote = watch("remote_allowed");
  const descLength = description.trim().length;

  const submit = async (formData: JobFormData) => {
    // Send null (not undefined) so clearing a salary on edit actually clears it.
    await onSubmit({
      formData: {
        ...formData,
        salary_min: formData.salary_min ?? null,
        salary_max: formData.salary_max ?? null,
      },
      skills,
    });
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate>
      <Section title="The role" description="What talents see first in search results and on the job page.">
        <Field label="Job title" htmlFor="title" error={errors.title?.message}>
          <input
            id="title"
            {...register("title")}
            placeholder="e.g. Senior Frontend Developer"
            className={inputClass(!!errors.title)}
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <Field label="Job type" htmlFor="employment_type" error={errors.employment_type?.message}>
            <SelectBox id="employment_type" {...register("employment_type")}>
              {EMPLOYMENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </SelectBox>
          </Field>
          <Field label="Experience level" htmlFor="experience_level" error={errors.experience_level?.message}>
            <SelectBox id="experience_level" {...register("experience_level")}>
              {EXPERIENCE_LEVELS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </SelectBox>
          </Field>
        </div>
      </Section>

      <Section title="Where" description="Where the person will work from.">
        <Field label="Workplace">
          <div role="radiogroup" aria-label="Workplace" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { value: false, icon: Buildings, title: "On-site", text: "Works from your office" },
              { value: true, icon: Globe, title: "Remote-friendly", text: "Can work from anywhere, fully or partly" },
            ].map((opt) => {
              const selected = !!remote === opt.value;
              const Icon = opt.icon;
              return (
                <button
                  key={opt.title}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setValue("remote_allowed", opt.value, { shouldDirty: true })}
                  className={`flex items-start gap-3 text-left rounded-lg border p-3 transition-colors ${
                    selected
                      ? "border-primary bg-blue-50 ring-1 ring-primary"
                      : "border-slate-300 bg-white hover:border-slate-400"
                  }`}
                >
                  <Icon size={20} className={selected ? "text-primary mt-0.5" : "text-slate-500 mt-0.5"} />
                  <span>
                    <span className="block text-sm font-semibold text-slate-900">{opt.title}</span>
                    <span className="block text-sm text-slate-600">{opt.text}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Field>

        <Field
          label="Location"
          htmlFor="location"
          error={errors.location?.message}
          hint={remote ? "Where your team is based, or the regions you can hire from." : undefined}
        >
          <div className="relative">
            <MapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
            <input
              id="location"
              {...register("location")}
              placeholder={remote ? "e.g. Europe, or Paris, France" : "e.g. Casablanca, Morocco"}
              className={`${inputClass(!!errors.location)} pl-9`}
            />
          </div>
        </Field>
      </Section>

      <Section title="Description" description="Responsibilities, requirements and what makes the role worth it.">
        <Field label="Job description" htmlFor="description" error={errors.description?.message}>
          <textarea
            id="description"
            {...register("description")}
            rows={10}
            placeholder={"About the role…\n\nWhat you'll do:\n- …\n\nWhat we're looking for:\n- …"}
            className={`${inputClass(!!errors.description)} h-auto py-2.5 leading-6 resize-y`}
          />
          <p className="mt-1 text-xs text-right text-slate-500 tabular-nums">
            {descLength < MIN_DESCRIPTION
              ? `${MIN_DESCRIPTION - descLength} more characters needed`
              : `${descLength} characters`}
          </p>
        </Field>
      </Section>

      <Section title="Salary" description="Optional, but jobs that show pay tend to get more applicants.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <Field label="Minimum" htmlFor="salary_min" error={errors.salary_min?.message}>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">$</span>
              <input
                id="salary_min"
                type="number"
                inputMode="numeric"
                min={0}
                step={1000}
                {...register("salary_min")}
                placeholder="50000"
                className={`${inputClass(!!errors.salary_min)} pl-7 tabular-nums`}
              />
            </div>
          </Field>
          <Field label="Maximum" htmlFor="salary_max" error={errors.salary_max?.message}>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">$</span>
              <input
                id="salary_max"
                type="number"
                inputMode="numeric"
                min={0}
                step={1000}
                {...register("salary_max")}
                placeholder="80000"
                className={`${inputClass(!!errors.salary_max)} pl-7 tabular-nums`}
              />
            </div>
          </Field>
        </div>
        <p className="text-sm text-slate-500 -mt-1">Leave both empty to hide the salary.</p>
      </Section>

      <Section title="Skills" description="Used to rank and match talent. Mark the must-haves as required.">
        <JobSkillsSelector selectedSkills={skills} onChange={setSkills} />
      </Section>

      {/* Sticky action bar */}
      <div className="sticky bottom-0 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-white/90 backdrop-blur border-t border-slate-300">
        <div className="flex items-center justify-end gap-2">
          {isEditing && isDirty && <span className="mr-auto text-sm text-slate-600">You have unsaved changes</span>}
          <button
            type="button"
            onClick={() => window.history.back()}
            className="h-10 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 disabled:opacity-60"
          >
            {isSubmitting && <CircleNotch size={16} className="animate-spin" />}
            {isEditing ? "Save changes" : "Publish job"}
          </button>
        </div>
      </div>
    </form>
  );
};

export default JobForm;
