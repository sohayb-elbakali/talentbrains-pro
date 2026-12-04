import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowDown, ArrowUp, CaretRight, ChartBar } from "@phosphor-icons/react";
import { useAuth } from "../../hooks/useAuth";
import { db } from "../../lib/supabase/index";
import { DashboardSkeleton } from "../../components/ui/Skeleton";

type Range = "7d" | "30d" | "90d" | "1y";

const RANGES: { value: Range; label: string; days: number }[] = [
  { value: "7d", label: "7 days", days: 7 },
  { value: "30d", label: "30 days", days: 30 },
  { value: "90d", label: "90 days", days: 90 },
  { value: "1y", label: "12 months", days: 365 },
];

const PIPELINE = [
  { key: "pending", label: "New", dot: "bg-slate-400", hex: "#94A3B8" },
  { key: "reviewed", label: "Reviewed", dot: "bg-blue-300", hex: "#93C5FD" },
  { key: "interview", label: "Interview", dot: "bg-blue-600", hex: "#2563EB" },
  { key: "offer", label: "Offer sent", dot: "bg-emerald-400", hex: "#34D399" },
  { key: "accepted", label: "Hired", dot: "bg-emerald-600", hex: "#059669" },
  { key: "rejected", label: "Rejected", dot: "bg-red-400", hex: "#F87171" },
  { key: "withdrawn", label: "Withdrawn", dot: "bg-slate-300", hex: "#CBD5E1" },
];

const C = { blue: "#2563EB", blueLight: "#BFDBFE", green: "#059669", grid: "#E2E8F0", axis: "#64748B" };

const tooltipStyle = {
  background: "white",
  border: "1px solid #CBD5E1",
  borderRadius: 8,
  fontSize: 13,
  boxShadow: "0 4px 12px -2px rgb(15 23 42 / 0.08)",
};

function ChartCard({
  title,
  note,
  legend,
  children,
  className = "",
}: {
  title: string;
  note?: string;
  legend?: { label: string; color: string }[];
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`bg-white rounded-xl border border-slate-300 shadow-sm p-5 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 mb-4">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <div className="flex items-center gap-3 text-sm text-slate-600">
          {legend?.map((l) => (
            <span key={l.label} className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: l.color }} />
              {l.label}
            </span>
          ))}
          {note && <span className="text-slate-500">{note}</span>}
        </div>
      </div>
      {children}
    </section>
  );
}

function EmptyChart({ text, height = 240 }: { text: string; height?: number }) {
  return (
    <div
      className="flex items-center justify-center text-sm text-slate-500 rounded-lg border border-dashed border-slate-300"
      style={{ height }}
    >
      {text}
    </div>
  );
}

const JOB_STATUS: Record<string, { label: string; dot: string }> = {
  active: { label: "Live", dot: "bg-emerald-500" },
  paused: { label: "Paused", dot: "bg-slate-400" },
  draft: { label: "Draft", dot: "bg-slate-300" },
  closed: { label: "Closed", dot: "bg-slate-300" },
};

const DAY = 86_400_000;
const appDate = (a: any) => new Date(a.applied_at || a.created_at).getTime();

interface Bucket {
  label: string;
  start: number;
  end: number;
  count: number;
}

/**
 * Applications per bucket for the chosen range. Short ranges use days,
 * 90 days uses weeks and 12 months uses months, so no application is dropped.
 */
function buildSeries(apps: any[], range: Range): Bucket[] {
  const buckets: Bucket[] = [];
  if (range === "1y") {
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1).getTime();
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1).getTime();
      buckets.push({ label: new Date(start).toLocaleDateString("en-US", { month: "short" }), start, end, count: 0 });
    }
  } else {
    const days = RANGES.find((r) => r.value === range)!.days;
    const step = range === "90d" ? 7 : 1;
    const tomorrow = new Date();
    tomorrow.setHours(0, 0, 0, 0);
    const endOfToday = tomorrow.getTime() + DAY;
    for (let i = Math.ceil(days / step) - 1; i >= 0; i--) {
      const end = endOfToday - i * step * DAY;
      const start = end - step * DAY;
      buckets.push({
        label: new Date(start).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        start,
        end,
        count: 0,
      });
    }
  }
  apps.forEach((a) => {
    const t = appDate(a);
    const b = buckets.find((x) => t >= x.start && t < x.end);
    if (b) b.count++;
  });
  return buckets;
}

const card = "bg-white rounded-xl border border-slate-300 shadow-sm";

const CompanyAnalyticsPage = () => {
  const { profile } = useAuth();
  const [range, setRange] = useState<Range>("30d");

  // Fetch once; the range is applied in the browser so switching is instant.
  const { data, isLoading } = useQuery({
    queryKey: ["company-analytics-raw", profile?.id],
    queryFn: async () => {
      if (!profile?.id) return null;
      const { data: company } = await db.getCompany(profile.id);
      if (!company) return null;
      const [{ data: jobs }, { data: apps }] = await Promise.all([
        db.getJobs({ company_id: company.id }),
        db.getApplications({ company_id: company.id }),
      ]);
      return { jobs: (jobs || []) as any[], apps: (apps || []) as any[] };
    },
    enabled: !!profile?.id,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const stats = useMemo(() => {
    if (!data) return null;
    const { jobs, apps } = data;
    const days = RANGES.find((r) => r.value === range)!.days;
    const now = Date.now();
    const inRange = apps.filter((a) => appDate(a) >= now - days * DAY);
    const prev = apps.filter((a) => appDate(a) >= now - 2 * days * DAY && appDate(a) < now - days * DAY);
    const change = prev.length ? Math.round(((inRange.length - prev.length) / prev.length) * 100) : null;

    const byStatus: Record<string, number> = {};
    apps.forEach((a) => (byStatus[a.status] = (byStatus[a.status] || 0) + 1));
    const interviewed = (byStatus.interview || 0) + (byStatus.offer || 0) + (byStatus.accepted || 0);

    const jobRows = jobs
      .map((j) => {
        const applicants = apps.filter((a) => a.job_id === j.id).length;
        const views = j.views_count ?? 0;
        return {
          id: j.id as string,
          title: j.title as string,
          status: j.status as string,
          views,
          applicants,
          conversion: views ? Math.round((applicants / views) * 100) : null,
        };
      })
      .sort((a, b) => b.applicants - a.applicants || b.views - a.views);

    // Last 6 months: applications received vs people hired (hire date = when marked hired).
    const nowD = new Date();
    const monthly = Array.from({ length: 6 }, (_, k) => {
      const i = 5 - k;
      const start = new Date(nowD.getFullYear(), nowD.getMonth() - i, 1).getTime();
      const end = new Date(nowD.getFullYear(), nowD.getMonth() - i + 1, 1).getTime();
      return {
        month: new Date(start).toLocaleDateString("en-US", { month: "short" }),
        applications: apps.filter((a) => appDate(a) >= start && appDate(a) < end).length,
        hires: apps.filter((a) => {
          if (a.status !== "accepted") return false;
          const t = new Date(a.updated_at || a.applied_at || a.created_at).getTime();
          return t >= start && t < end;
        }).length,
      };
    });

    const pie = PIPELINE.map((p) => ({ name: p.label, value: byStatus[p.key] || 0, hex: p.hex })).filter((p) => p.value > 0);

    return {
      total: apps.length,
      monthly,
      pie,
      topJobs: jobRows.slice(0, 6).map((j) => ({
        name: j.title.length > 22 ? `${j.title.slice(0, 21)}…` : j.title,
        Applicants: j.applicants,
        Views: j.views,
      })),
      inRange: inRange.length,
      change,
      activeJobs: jobs.filter((j) => j.status === "active").length,
      totalJobs: jobs.length,
      waiting: byStatus.pending || 0,
      hired: byStatus.accepted || 0,
      interviewRate: apps.length ? Math.round((interviewed / apps.length) * 100) : 0,
      byStatus,
      series: buildSeries(apps, range),
      jobRows,
    };
  }, [data, range]);

  if (isLoading && !data) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 sm:px-6 py-6">
        <div className="max-w-6xl mx-auto">
          <DashboardSkeleton />
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="text-center">
          <ChartBar size={32} className="text-slate-400 mx-auto mb-2" />
          <h2 className="text-lg font-semibold text-slate-900">No analytics yet</h2>
          <p className="text-sm text-slate-600 mt-1">Complete your company profile and post a job to see results here.</p>
        </div>
      </div>
    );
  }

  const rangeLabel = RANGES.find((r) => r.value === range)!.label;

  const kpis = [
    {
      label: `Applications, last ${rangeLabel}`,
      value: stats.inRange,
      foot:
        stats.change === null ? (
          <span className="text-slate-500">No data for the period before</span>
        ) : (
          <span className={`inline-flex items-center gap-1 ${stats.change >= 0 ? "text-emerald-700" : "text-red-600"}`}>
            {stats.change >= 0 ? <ArrowUp size={12} weight="bold" /> : <ArrowDown size={12} weight="bold" />}
            {Math.abs(stats.change)}% vs previous {rangeLabel}
          </span>
        ),
    },
    {
      label: "Waiting for review",
      value: stats.waiting,
      foot: stats.waiting ? (
        <Link to="/company/applicants" className="text-primary font-medium hover:underline">
          Review now →
        </Link>
      ) : (
        <span className="text-slate-500">You're all caught up</span>
      ),
    },
    {
      label: "Reached interview",
      value: `${stats.interviewRate}%`,
      foot: <span className="text-slate-500">of all {stats.total} applicants</span>,
    },
    {
      label: "Hired",
      value: stats.hired,
      foot: (
        <span className="text-slate-500">
          {stats.activeJobs} live job{stats.activeJobs === 1 ? "" : "s"} of {stats.totalJobs}
        </span>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Analytics</h1>
            <p className="text-sm text-slate-600 mt-1">How your jobs and hiring pipeline are doing.</p>
          </div>
          <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 shadow-sm" role="group" aria-label="Date range">
            {RANGES.map((r) => (
              <button
                key={r.value}
                onClick={() => setRange(r.value)}
                aria-pressed={range === r.value}
                className={`h-8 px-3 rounded-md text-sm transition-colors ${
                  range === r.value ? "bg-primary text-white font-medium" : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </header>

        {/* KPIs */}
        <section className={`${card} grid grid-cols-2 lg:grid-cols-4 mb-6`}>
          {kpis.map((k, i) => (
            <div
              key={k.label}
              className={`px-5 py-4 border-slate-200 ${i % 2 === 1 ? "border-l" : ""} ${i >= 2 ? "border-t lg:border-t-0" : ""} ${
                i === 2 ? "lg:border-l" : ""
              }`}
            >
              <p className="text-sm text-slate-600">{k.label}</p>
              <p className="mt-1 text-3xl font-semibold text-slate-900 tabular-nums">{k.value}</p>
              <p className="mt-1 text-sm">{k.foot}</p>
            </div>
          ))}
        </section>

        {/* Row 1: trend + pipeline donut */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 mb-6">
          <ChartCard
            title="Applications over time"
            note={range === "1y" ? "Per month" : range === "90d" ? "Per week" : "Per day"}
          >
            {stats.inRange === 0 ? (
              <EmptyChart text={`No applications in the last ${rangeLabel}.`} height={280} />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={stats.series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="appsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={C.blue} stopOpacity={0.22} />
                      <stop offset="100%" stopColor={C.blue} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={C.grid} vertical={false} />
                  <XAxis dataKey="label" stroke={C.axis} fontSize={12} tickLine={false} axisLine={false} minTickGap={20} dy={6} />
                  <YAxis stroke={C.axis} fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    cursor={{ stroke: "#94A3B8", strokeDasharray: "4 4" }}
                    contentStyle={tooltipStyle}
                    formatter={(v: any) => [v, "Applications"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke={C.blue}
                    strokeWidth={2.5}
                    fill="url(#appsFill)"
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff", fill: C.blue }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </ChartCard>

          <ChartCard title="Pipeline" note="All time">
            {stats.total === 0 ? (
              <EmptyChart text="No applicants yet." height={280} />
            ) : (
              <>
                <div className="relative h-[170px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.pie}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={56}
                        outerRadius={80}
                        paddingAngle={stats.pie.length > 1 ? 2 : 0}
                        stroke="none"
                        startAngle={90}
                        endAngle={-270}
                      >
                        {stats.pie.map((p) => (
                          <Cell key={p.name} fill={p.hex} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-2xl font-semibold text-slate-900 tabular-nums">{stats.total}</span>
                    <span className="text-xs text-slate-500">applicants</span>
                  </div>
                </div>
                <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
                  {PIPELINE.map((p) => {
                    const n = stats.byStatus[p.key] || 0;
                    return (
                      <li key={p.key} className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-slate-700 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: p.hex }} />
                          <span className="truncate">{p.label}</span>
                        </span>
                        <span className={`tabular-nums ${n ? "font-medium text-slate-900" : "text-slate-400"}`}>{n}</span>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </ChartCard>
        </div>

        {/* Row 2: jobs comparison + monthly */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <ChartCard
            title="Top jobs"
            legend={[
              { label: "Views", color: C.blueLight },
              { label: "Applicants", color: C.blue },
            ]}
          >
            {stats.topJobs.length === 0 ? (
              <EmptyChart text="Post a job to compare results." />
            ) : (
              <ResponsiveContainer width="100%" height={Math.max(200, stats.topJobs.length * 52)}>
                <BarChart data={stats.topJobs} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }} barGap={3}>
                  <CartesianGrid stroke={C.grid} horizontal={false} />
                  <XAxis type="number" stroke={C.axis} fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={130}
                    stroke={C.axis}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#334155" }}
                  />
                  <Tooltip cursor={{ fill: "#F1F5F9" }} contentStyle={tooltipStyle} />
                  <Bar dataKey="Views" fill={C.blueLight} radius={[0, 4, 4, 0]} barSize={12} />
                  <Bar dataKey="Applicants" fill={C.blue} radius={[0, 4, 4, 0]} barSize={12} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>

          <ChartCard
            title="Last 6 months"
            legend={[
              { label: "Applications", color: C.blue },
              { label: "Hires", color: C.green },
            ]}
          >
            {stats.monthly.every((m) => !m.applications && !m.hires) ? (
              <EmptyChart text="No activity in the last 6 months." />
            ) : (
              <ResponsiveContainer width="100%" height={Math.max(200, stats.topJobs.length * 52)}>
                <BarChart data={stats.monthly} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barGap={4}>
                  <CartesianGrid stroke={C.grid} vertical={false} />
                  <XAxis dataKey="month" stroke={C.axis} fontSize={12} tickLine={false} axisLine={false} dy={6} />
                  <YAxis stroke={C.axis} fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip cursor={{ fill: "#F1F5F9" }} contentStyle={tooltipStyle} />
                  <Bar dataKey="applications" name="Applications" fill={C.blue} radius={[4, 4, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="hires" name="Hires" fill={C.green} radius={[4, 4, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>

        {/* Jobs table */}
        <section className={card}>
          <div className="flex items-baseline justify-between gap-3 px-5 pt-5 pb-3">
            <h2 className="text-base font-semibold text-slate-900">Jobs</h2>
            <span className="text-sm text-slate-500">Most applicants first</span>
          </div>
          {stats.jobRows.length === 0 ? (
            <p className="px-5 pb-6 text-sm text-slate-500">
              No jobs yet.{" "}
              <Link to="/company/jobs/create" className="text-primary font-medium hover:underline">
                Post your first job
              </Link>
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-y border-slate-200 bg-slate-50 text-left text-slate-600">
                    <th className="font-medium px-5 py-2.5">Job</th>
                    <th className="font-medium px-3 py-2.5">Status</th>
                    <th className="font-medium px-3 py-2.5 text-right">Views</th>
                    <th className="font-medium px-3 py-2.5 text-right">Applicants</th>
                    <th className="font-medium px-3 py-2.5 text-right">Conversion</th>
                    <th className="px-5 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {stats.jobRows.map((j) => {
                    const st = JOB_STATUS[j.status] ?? { label: j.status, dot: "bg-slate-300" };
                    return (
                      <tr key={j.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3 max-w-[18rem]">
                          <Link to={`/company/jobs/${j.id}`} className="font-medium text-slate-900 hover:text-primary truncate block">
                            {j.title}
                          </Link>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 text-slate-700">
                            <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                            {st.label}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-slate-700">{j.views}</td>
                        <td className="px-3 py-3 text-right tabular-nums font-medium text-slate-900">{j.applicants}</td>
                        <td className="px-3 py-3 text-right tabular-nums text-slate-700">
                          {j.conversion === null ? "—" : `${j.conversion}%`}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link
                            to={`/company/applicants?job=${j.id}`}
                            className="inline-flex items-center gap-0.5 text-primary font-medium hover:underline whitespace-nowrap"
                          >
                            Applicants <CaretRight size={12} weight="bold" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default CompanyAnalyticsPage;
