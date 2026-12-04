import {
  Briefcase,
  CaretRight,
  Check,
  Envelope,
  MagnifyingGlass,
  MapPin,
  Sparkle,
  Users,
  WarningCircle,
} from "@phosphor-icons/react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../hooks/useAuth";
import { db, supabase } from "../../lib/supabase/index";
import { SearchField, SelectFilter, SortSelect } from "../../components/ui/FilterControls";
import { pretty } from "../../lib/jobFormat";

const MATCHING_API_URL = import.meta.env.VITE_MATCHING_API_URL || "http://localhost:8000/api/v1/matching";

interface Job {
  id: string;
  title: string;
  location?: string;
  employment_type?: string;
  status: string;
}

interface Match {
  talentId: string;
  score: number;
  skills: number;
  experience: number;
  location: number;
  matched: string[];
  missing: string[];
  name: string;
  avatar: string | null;
  email?: string;
  title?: string;
  place?: string;
  years?: number;
}

const initials = (name?: string) =>
  (name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");

/** Blue progress ring with the score in the middle. */
function ScoreRing({ value }: { value: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="relative w-14 h-14 flex-shrink-0" aria-label={`${v}% match`}>
      <svg viewBox="0 0 52 52" className="w-14 h-14 -rotate-90">
        <circle cx="26" cy="26" r={r} fill="none" stroke="#E2E8F0" strokeWidth="5" />
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          stroke="#2563EB"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-slate-900 tabular-nums">
        {v}%
      </span>
    </div>
  );
}

function Breakdown({ label, value }: { label: string; value: number }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-600">{label}</span>
        <span className="font-medium text-slate-900 tabular-nums">{v}%</span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-primary" style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}

async function fetchMatches(jobId: string): Promise<Match[]> {
  const res = await fetch(`${MATCHING_API_URL}/job/${jobId}/talents?limit=20`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("The matching service didn't respond. Make sure it's running and try again.");
  const results: any[] = await res.json();

  const ids = results.map((m) => m.talent_id).filter(Boolean);
  const talents: Record<string, any> = {};
  if (ids.length) {
    const { data } = await supabase
      .from("talents")
      .select("id, title, location, years_of_experience, profile:profiles(full_name, avatar_url, email)")
      .in("id", ids);
    (data || []).forEach((t: any) => (talents[t.id] = t));
  }

  return results
    .map((m) => {
      const t = talents[m.talent_id] || {};
      return {
        talentId: m.talent_id,
        score: m.match_score || 0,
        skills: m.skill_match_score || 0,
        experience: m.experience_match_score || 0,
        location: m.location_match_score || 0,
        matched: m.matched_skills || [],
        missing: m.missing_skills || [],
        name: t.profile?.full_name || "Candidate",
        avatar: t.profile?.avatar_url || null,
        email: t.profile?.email,
        title: t.title,
        place: t.location || m.location,
        years: t.years_of_experience,
      };
    })
    .sort((a, b) => b.score - a.score);
}

const CompanyMatchesPage = () => {
  const { profile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedJobId = searchParams.get("job_id");

  const [jobQuery, setJobQuery] = useState("");
  const [talentQuery, setTalentQuery] = useState("");
  const [minScore, setMinScore] = useState("0");
  const [sort, setSort] = useState<"score" | "skills" | "experience">("score");

  const { data: jobs = [], isLoading: jobsLoading } = useQuery<Job[]>({
    queryKey: ["company-active-jobs", profile?.id],
    queryFn: async () => {
      const { data: company } = await db.getCompany(profile!.id);
      if (!company) return [];
      const { data } = await db.getJobs({ company_id: company.id });
      return (data || []).filter((j: any) => j.status === "active");
    },
    enabled: !!profile?.id,
    staleTime: 5 * 60 * 1000,
  });

  // Pick the first job automatically so the page is never empty.
  useEffect(() => {
    if (!jobsLoading && jobs.length && (!selectedJobId || !jobs.some((j) => j.id === selectedJobId))) {
      setSearchParams({ job_id: jobs[0].id }, { replace: true });
    }
  }, [jobsLoading, jobs, selectedJobId, setSearchParams]);

  const {
    data: matches = [],
    isLoading: matchesLoading,
    error: matchesError,
    refetch,
  } = useQuery({
    queryKey: ["company-job-matches", selectedJobId],
    queryFn: () => fetchMatches(selectedJobId!),
    enabled: !!selectedJobId,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const filteredJobs = useMemo(() => {
    const q = jobQuery.trim().toLowerCase();
    return q ? jobs.filter((j) => `${j.title} ${j.location ?? ""}`.toLowerCase().includes(q)) : jobs;
  }, [jobs, jobQuery]);

  const visible = useMemo(() => {
    const q = talentQuery.trim().toLowerCase();
    const min = Number(minScore);
    return matches
      .filter((m) => m.score >= min)
      .filter(
        (m) =>
          !q ||
          m.name.toLowerCase().includes(q) ||
          (m.title || "").toLowerCase().includes(q) ||
          m.matched.some((s) => s.toLowerCase().includes(q))
      )
      .sort((a, b) => (sort === "skills" ? b.skills - a.skills : sort === "experience" ? b.experience - a.experience : b.score - a.score));
  }, [matches, talentQuery, minScore, sort]);

  const selectedJob = jobs.find((j) => j.id === selectedJobId);
  const strong = matches.filter((m) => m.score >= 80).length;

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <header className="mb-5">
          <h1 className="text-2xl font-semibold text-slate-900">Matches</h1>
          <p className="text-sm text-slate-600 mt-1">Talent ranked by how well they fit each of your live jobs.</p>
        </header>

        {!jobsLoading && jobs.length === 0 ? (
          <div className={`bg-white rounded-xl border border-slate-300 shadow-sm px-6 py-14 text-center`}>
            <Briefcase size={32} className="text-slate-400 mx-auto mb-2" />
            <h2 className="text-base font-semibold text-slate-900">No live jobs</h2>
            <p className="text-sm text-slate-600 mt-1 mb-5">Publish a job to start getting matched with talent.</p>
            <Link
              to="/company/jobs/create"
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90"
            >
              Post a job
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-6 items-start">
            {/* Job picker */}
            <aside className="bg-white rounded-xl border border-slate-300 shadow-sm lg:sticky lg:top-20">
              <div className="p-3 border-b border-slate-200">
                <p className="text-sm font-medium text-slate-900 mb-2 px-1">
                  Your live jobs <span className="text-slate-500 font-normal">· {jobs.length}</span>
                </p>
                <div className="relative">
                  <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                  <input
                    value={jobQuery}
                    onChange={(e) => setJobQuery(e.target.value)}
                    placeholder="Search jobs"
                    aria-label="Search jobs"
                    className="w-full h-9 rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm placeholder:text-slate-500 hover:border-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                </div>
              </div>
              <ul className="p-1.5 max-h-[60vh] overflow-y-auto">
                {jobsLoading
                  ? [1, 2, 3].map((i) => (
                      <li key={i} className="px-3 py-2.5 animate-pulse">
                        <span className="block h-3 w-40 rounded bg-slate-200" />
                        <span className="block h-3 w-24 rounded bg-slate-100 mt-2" />
                      </li>
                    ))
                  : filteredJobs.map((job) => {
                      const active = job.id === selectedJobId;
                      return (
                        <li key={job.id}>
                          <button
                            onClick={() => setSearchParams({ job_id: job.id })}
                            aria-current={active ? "true" : undefined}
                            className={`w-full text-left rounded-lg px-3 py-2.5 transition-colors ${
                              active ? "bg-blue-50 ring-1 ring-primary" : "hover:bg-slate-50"
                            }`}
                          >
                            <span className={`block text-sm font-medium truncate ${active ? "text-primary" : "text-slate-900"}`}>
                              {job.title}
                            </span>
                            <span className="block text-sm text-slate-500 truncate">
                              {[job.location, pretty(job.employment_type)].filter(Boolean).join(" · ") || "No location"}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                {!jobsLoading && filteredJobs.length === 0 && (
                  <li className="px-3 py-6 text-center text-sm text-slate-500">No jobs match "{jobQuery}"</li>
                )}
              </ul>
            </aside>

            {/* Results */}
            <main className="min-w-0 space-y-4">
              {selectedJob && (
                <section className="bg-white rounded-xl border border-slate-300 shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-slate-600">Matching talent for</p>
                    <Link to={`/company/jobs/${selectedJob.id}`} className="text-lg font-semibold text-slate-900 hover:text-primary truncate block">
                      {selectedJob.title}
                    </Link>
                  </div>
                  {!matchesLoading && !matchesError && (
                    <div className="flex items-center gap-4 text-sm">
                      <span>
                        <span className="font-semibold text-slate-900 tabular-nums">{matches.length}</span>{" "}
                        <span className="text-slate-600">matches</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Sparkle size={14} weight="fill" className="text-primary" />
                        <span className="font-semibold text-slate-900 tabular-nums">{strong}</span>
                        <span className="text-slate-600">strong (80%+)</span>
                      </span>
                    </div>
                  )}
                </section>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <SearchField
                  value={talentQuery}
                  onChange={setTalentQuery}
                  placeholder="Search by name, title or skill"
                  className="flex-1 min-w-[14rem]"
                />
                <SelectFilter
                  value={minScore}
                  onChange={setMinScore}
                  ariaLabel="Minimum match score"
                  segments={[
                    { value: "0", label: "Any score" },
                    { value: "60", label: "60% and up" },
                    { value: "80", label: "80% and up" },
                  ]}
                  icon={<Sparkle size={16} />}
                />
                <SortSelect
                  value={sort}
                  onChange={setSort}
                  options={[
                    { value: "score", label: "Best match" },
                    { value: "skills", label: "Best skills fit" },
                    { value: "experience", label: "Most experience fit" },
                  ]}
                />
              </div>

              {matchesLoading || (!selectedJobId && jobsLoading) ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="bg-white rounded-xl border border-slate-300 p-5 animate-pulse flex gap-4">
                      <span className="w-12 h-12 rounded-full bg-slate-200" />
                      <span className="flex-1 space-y-2">
                        <span className="block h-3 w-48 rounded bg-slate-200" />
                        <span className="block h-3 w-32 rounded bg-slate-100" />
                      </span>
                      <span className="w-14 h-14 rounded-full bg-slate-100" />
                    </div>
                  ))}
                </div>
              ) : matchesError ? (
                <div className="bg-white rounded-xl border border-slate-300 px-6 py-12 text-center">
                  <WarningCircle size={32} className="text-red-500 mx-auto mb-2" />
                  <p className="text-sm text-slate-700">{(matchesError as Error).message}</p>
                  <button
                    onClick={() => refetch()}
                    className="mt-4 h-9 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Try again
                  </button>
                </div>
              ) : visible.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-300 px-6 py-14 text-center">
                  <Users size={32} className="text-slate-400 mx-auto mb-2" />
                  <h3 className="text-base font-semibold text-slate-900">
                    {matches.length ? "No matches with these filters" : "No matches yet"}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    {matches.length
                      ? "Try a lower score or clear the search."
                      : "Add more skills to the job to help us find the right people."}
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {visible.map((m) => (
                    <li
                      key={m.talentId}
                      className="bg-white rounded-xl border border-slate-300 shadow-sm p-5 hover:border-slate-400 hover:shadow-md transition-all"
                    >
                      <div className="flex items-start gap-4">
                        {m.avatar ? (
                          <img src={m.avatar} alt="" className="w-12 h-12 rounded-full object-cover border border-slate-200 flex-shrink-0" />
                        ) : (
                          <span className="w-12 h-12 rounded-full bg-blue-50 border border-blue-100 text-primary font-semibold flex items-center justify-center flex-shrink-0">
                            {initials(m.name)}
                          </span>
                        )}

                        <div className="min-w-0 flex-1">
                          <h3 className="text-base font-semibold text-slate-900 truncate">{m.name}</h3>
                          <p className="text-sm text-slate-700 truncate">{m.title || "No title"}</p>
                          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
                            {m.place && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin size={14} /> {m.place}
                              </span>
                            )}
                            {!!m.years && <span>{m.years}+ years experience</span>}
                          </p>
                        </div>

                        <ScoreRing value={m.score} />
                      </div>

                      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-3">
                        <Breakdown label="Skills" value={m.skills} />
                        <Breakdown label="Experience" value={m.experience} />
                        <Breakdown label="Location" value={m.location} />
                      </div>

                      {(m.matched.length > 0 || m.missing.length > 0) && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {m.matched.map((s) => (
                            <span
                              key={`has-${s}`}
                              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-blue-50 border border-blue-100 text-sm text-blue-800"
                            >
                              <Check size={12} weight="bold" /> {s}
                            </span>
                          ))}
                          {m.missing.map((s) => (
                            <span
                              key={`miss-${s}`}
                              title="Required by the job, not on their profile"
                              className="inline-flex items-center h-7 px-2.5 rounded-md border border-dashed border-slate-300 text-sm text-slate-500"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-4 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">
                        {m.email && (
                          <a
                            href={`mailto:${m.email}?subject=${encodeURIComponent(selectedJob ? `About the ${selectedJob.title} role` : "A role you might like")}`}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 hover:border-slate-400"
                          >
                            <Envelope size={16} /> Email
                          </a>
                        )}
                        <Link
                          to={`/talents/${m.talentId}`}
                          className="inline-flex items-center gap-1 h-9 px-3.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90"
                        >
                          View profile <CaretRight size={14} weight="bold" />
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </main>
          </div>
        )}
      </div>
    </div>
  );
};

export default CompanyMatchesPage;
