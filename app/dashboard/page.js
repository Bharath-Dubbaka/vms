// - **Date & Time Filters** (`Today`, `This Week`, `Last Week`, `This Month`, `Last Month`, `All Time`, `Custom Date & Time` with exact `datetime-local`) + **Date Basis** (`Submitted Date`, `Status Activity in Period`, `Last Updated`, `Interview Date`, `Expected Joining Date`, `Travel Date`).
// - **Dimension Filters**: `WC/BC`, `Client`, `Requirement`, `Source Type (Internal / Agency)`, `Specific Recruiter or Agency`, `Status Group`, `Exact Status`, and `Search`.
// - **Every KPI card, status bar, recruiter/agency cell, and client cell is clickable**—opening the **Interactive Drill-Down Table** right below/above with candidate details, passport, EJD, travel date, quick links, and **Export Drill-Down Excel (`.xlsx`)**.
// - **Multi-sheet Master Excel Export** reflecting your exact active filters!

"use client";
import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useUser } from "../../lib/useUser";
import { useData } from "../../lib/useData";
import {
   COLLAR_TYPES,
   COLLAR_LABELS,
   STATUSES,
   STATUS_GROUPS,
   STATUS_GROUP_LABELS,
} from "../../lib/constants";
import {
   DEFAULT_FILTERS,
   filterRequirements,
   filterCandidates,
   buildSummary,
   formatDateTime,
   submitterOf,
} from "../../lib/reporting";
import { exportFullReport, exportCandidatesExcel } from "../../lib/exportExcel";
import AppShell from "../components/AppShell";
import {
   Card,
   Badge,
   FullLoader,
   BAR_COLORS,
   inputCls,
   btnPrimary,
   btnGhost,
} from "../components/ui";

const PERIODS = [
   ["today", "Today"],
   ["week", "This Week"],
   ["lastWeek", "Last Week"],
   ["month", "This Month"],
   ["lastMonth", "Last Month"],
   ["all", "All Time"],
   ["custom", "Custom Date/Time"],
];

export default function Dashboard() {
   const { user, profile, loading } = useUser();
   const { reqs, cands, clients, recruiters, agencies, ready } =
      useData(profile);

   const [filters, setFilters] = useState(DEFAULT_FILTERS);
   const [tab, setTab] = useState("overview"); // overview | submitters | clients | onboarding
   const [drill, setDrill] = useState(null); // { title, list }

   const [now, setNow] = useState(null);
   useEffect(() => {
      setNow(new Date());
   }, []);

   const filteredReqs = useMemo(
      () => filterRequirements(reqs, filters, now),
      [reqs, filters, now],
   );
   const filteredCands = useMemo(
      () => filterCandidates(cands, reqs, filters, now),
      [cands, reqs, filters, now],
   );
   const summary = useMemo(
      () =>
         buildSummary(filteredReqs, filteredCands, {
            agencies,
            recruiters,
            clients,
         }),
      [filteredReqs, filteredCands, agencies, recruiters, clients],
   );

   if (loading || !ready) return <FullLoader />;

   const isStaff = profile.role === "staffing";
   const reqMap = Object.fromEntries(reqs.map((r) => [r.id, r]));
   const maxStatusCount = Math.max(
      1,
      ...STATUSES.map((s) => summary.statusCounts[s] || 0),
   );

   function openDrill(title, list) {
      setDrill({ title, list });
   }

   const kpis = [
      {
         label: "Requirements (WC / BC)",
         value: `${summary.kpis.totalReqs} (${summary.kpis.wcReqs} WC · ${summary.kpis.bcReqs} BC)`,
         color: "text-indigo-600",
         onClick: () => openDrill("All Filtered Candidates", filteredCands),
      },
      {
         label: "Total Submissions",
         value: summary.kpis.totalSubmissions,
         color: "text-slate-900",
         onClick: () => openDrill("Total Submissions", filteredCands),
      },
      {
         label: "Active Interviews",
         value: summary.kpis.interviewsCount,
         color: "text-amber-600",
         onClick: () =>
            openDrill(
               "Candidates in Interview Stages",
               filteredCands.filter((c) =>
                  STATUS_GROUPS.interviews.includes(c.status),
               ),
            ),
      },
      {
         label: "Paperworks (Offer Req)",
         value: summary.kpis.paperworksCount,
         color: "text-indigo-700",
         onClick: () =>
            openDrill(
               "Paperworks (Offer Requested)",
               filteredCands.filter((c) =>
                  STATUS_GROUPS.paperworks.includes(c.status),
               ),
            ),
      },
      {
         label: "Offer Accepted & Notice",
         value: summary.kpis.offerNoticeCount,
         color: "text-violet-600",
         onClick: () =>
            openDrill(
               "Offer Accepted & Serving Notice Period",
               filteredCands.filter((c) =>
                  STATUS_GROUPS.offerNotice.includes(c.status),
               ),
            ),
      },
      {
         label: "Mobilization (Visa/Ticket/Travel)",
         value: summary.kpis.mobilizationCount,
         color: "text-cyan-700",
         onClick: () =>
            openDrill(
               "Mobilization (Visa / Ticket / Travel / Pickup)",
               filteredCands.filter((c) =>
                  STATUS_GROUPS.mobilization.includes(c.status),
               ),
            ),
      },
      {
         label: "Joined",
         value: summary.kpis.joinedCount,
         color: "text-emerald-600",
         onClick: () =>
            openDrill(
               "Joined Candidates",
               filteredCands.filter((c) => c.status === "Joined"),
            ),
      },
      {
         label: "Rejected / Declined / Backout",
         value: summary.kpis.droppedCount,
         color: "text-rose-600",
         onClick: () =>
            openDrill(
               "Rejected / Declined / Backout",
               filteredCands.filter((c) =>
                  STATUS_GROUPS.dropped.includes(c.status),
               ),
            ),
      },
   ];

   const tabBtn = (id, label) => (
      <button
         key={id}
         type="button"
         onClick={() => setTab(id)}
         className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
            tab === id
               ? "bg-indigo-600 text-white"
               : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
         }`}
      >
         {label}
      </button>
   );

   return (
      <AppShell
         user={user}
         profile={profile}
         title={
            isStaff
               ? "Management Reporting Hub"
               : `Welcome, ${user.email.split("@")[0]}`
         }
         subtitle={
            isStaff
               ? "Click any metric, status, recruiter, or client to drill down · Export anytime to Excel"
               : `${profile.companyId} · Requirement & candidate overview`
         }
         actions={
            <div className="flex flex-wrap gap-2">
               <button
                  type="button"
                  className={btnGhost}
                  onClick={() =>
                     exportFullReport({
                        reqs: filteredReqs,
                        cands: filteredCands,
                        clients,
                        agencies,
                        recruiters,
                        filters,
                     })
                  }
               >
                  ⬇ Export Full Report (.xlsx)
               </button>
               {isStaff && (
                  <Link href="/requirements?new=1" className={btnPrimary}>
                     + New requirement
                  </Link>
               )}
            </div>
         }
      >
         {/* Global Multi-Dimension Date/Time Filter Bar */}
         <Card className="space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
               {PERIODS.map(([val, label]) => (
                  <button
                     key={val}
                     type="button"
                     onClick={() => setFilters({ ...filters, period: val })}
                     className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        filters.period === val
                           ? "bg-indigo-600 text-white"
                           : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                     }`}
                  >
                     {label}
                  </button>
               ))}
               <button
                  type="button"
                  onClick={() => {
                     setFilters(DEFAULT_FILTERS);
                     setDrill(null);
                  }}
                  className="ml-auto text-xs font-medium text-indigo-600 hover:underline"
               >
                  Reset all filters
               </button>
            </div>

            {filters.period === "custom" && (
               <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
                  <div>
                     <label className="mb-1 block text-xs text-slate-500">
                        From Date & Time
                     </label>
                     <input
                        type="datetime-local"
                        className={inputCls}
                        value={filters.from}
                        onChange={(e) =>
                           setFilters({ ...filters, from: e.target.value })
                        }
                     />
                  </div>
                  <div>
                     <label className="mb-1 block text-xs text-slate-500">
                        To Date & Time
                     </label>
                     <input
                        type="datetime-local"
                        className={inputCls}
                        value={filters.to}
                        onChange={(e) =>
                           setFilters({ ...filters, to: e.target.value })
                        }
                     />
                  </div>
               </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
               <select
                  className={inputCls}
                  value={filters.dateBasis}
                  onChange={(e) =>
                     setFilters({ ...filters, dateBasis: e.target.value })
                  }
               >
                  <option value="createdAt">Date Basis: Submission Date</option>
                  <option value="statusActivity">
                     Date Basis: Status Activity
                  </option>
                  <option value="updatedAt">Date Basis: Last Updated</option>
                  <option value="interviewDate">
                     Date Basis: Interview Date
                  </option>
                  <option value="expectedJoiningDate">
                     Date Basis: Expected Joining Date
                  </option>
                  <option value="travelDate">Date Basis: Travel Date</option>
                  <option value="joinedDate">Date Basis: Joined Date</option>
               </select>

               <select
                  className={inputCls}
                  value={filters.collarType}
                  onChange={(e) =>
                     setFilters({ ...filters, collarType: e.target.value })
                  }
               >
                  <option value="all">Collar: All (WC & BC)</option>
                  {COLLAR_TYPES.map((c) => (
                     <option key={c} value={c}>
                        {COLLAR_LABELS[c]}
                     </option>
                  ))}
               </select>

               <select
                  className={inputCls}
                  value={filters.clientId}
                  onChange={(e) =>
                     setFilters({ ...filters, clientId: e.target.value })
                  }
               >
                  <option value="all">Client: All</option>
                  {clients.map((cl) => (
                     <option key={cl.id} value={cl.id}>
                        {cl.name}
                     </option>
                  ))}
               </select>

               <select
                  className={inputCls}
                  value={filters.requirementId}
                  onChange={(e) =>
                     setFilters({ ...filters, requirementId: e.target.value })
                  }
               >
                  <option value="all">Requirement: All</option>
                  {reqs.map((r) => (
                     <option key={r.id} value={r.id}>
                        {r.title}
                     </option>
                  ))}
               </select>

               {isStaff && (
                  <select
                     className={inputCls}
                     value={
                        filters.submitterId !== "all"
                           ? `id:${filters.submitterId}`
                           : `src:${filters.sourceType}`
                     }
                     onChange={(e) => {
                        const val = e.target.value;
                        if (val.startsWith("src:")) {
                           setFilters({
                              ...filters,
                              sourceType: val.slice(4),
                              submitterId: "all",
                           });
                        } else {
                           setFilters({
                              ...filters,
                              sourceType: "all",
                              submitterId: val.slice(3),
                           });
                        }
                     }}
                  >
                     <option value="src:all">Submitter: All Sources</option>
                     <option value="src:internal">
                        All Internal Recruiters
                     </option>
                     <option value="src:agency">All Agencies</option>
                     <optgroup label="Internal Recruiters">
                        {recruiters.map((r) => (
                           <option key={r.id} value={`id:${r.id}`}>
                              {r.name}
                           </option>
                        ))}
                     </optgroup>
                     <optgroup label="Agencies">
                        {agencies.map((a) => (
                           <option key={a.id} value={`id:${a.id}`}>
                              {a.name}
                           </option>
                        ))}
                     </optgroup>
                  </select>
               )}

               <select
                  className={inputCls}
                  value={
                     filters.status !== "all"
                        ? `st:${filters.status}`
                        : `grp:${filters.statusGroup}`
                  }
                  onChange={(e) => {
                     const val = e.target.value;
                     if (val.startsWith("grp:")) {
                        setFilters({
                           ...filters,
                           statusGroup: val.slice(4),
                           status: "all",
                        });
                     } else {
                        setFilters({
                           ...filters,
                           statusGroup: "all",
                           status: val.slice(3),
                        });
                     }
                  }}
               >
                  {Object.entries(STATUS_GROUP_LABELS).map(([k, lbl]) => (
                     <option key={k} value={`grp:${k}`}>
                        {lbl}
                     </option>
                  ))}
                  <optgroup label="Exact Status">
                     {STATUSES.map((s) => (
                        <option key={s} value={`st:${s}`}>
                           {s}
                        </option>
                     ))}
                  </optgroup>
               </select>
            </div>

            <input
               className={inputCls}
               placeholder="Quick search candidate name, passport number, phone, email, recruiter/agency, client..."
               value={filters.search}
               onChange={(e) =>
                  setFilters({ ...filters, search: e.target.value })
               }
            />
         </Card>

         {/* Clickable KPI Cards */}
         <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {kpis.map((k) => (
               <button
                  key={k.label}
                  type="button"
                  onClick={k.onClick}
                  className="text-left"
               >
                  <Card className="p-4 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md">
                     <p className="text-xs font-medium text-slate-500">
                        {k.label}
                     </p>
                     <p className={`mt-2 text-2xl font-semibold ${k.color}`}>
                        {k.value}
                     </p>
                     <p className="mt-1 text-[11px] text-indigo-600">
                        Click to inspect →
                     </p>
                  </Card>
               </button>
            ))}
         </div>

         {/* Interactive Drill-Down Table */}
         {drill && (
            <Card className="overflow-hidden border-indigo-300">
               <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-indigo-50/70 px-5 py-3">
                  <div>
                     <h3 className="font-semibold text-indigo-950">
                        {drill.title} ({drill.list.length})
                     </h3>
                  </div>
                  <div className="flex gap-2">
                     <button
                        type="button"
                        className={btnGhost}
                        onClick={() =>
                           exportCandidatesExcel(
                              drill.list,
                              reqs,
                              agencies,
                              recruiters,
                              "DrillDown",
                           )
                        }
                     >
                        ⬇ Export List (.xlsx)
                     </button>
                     <button
                        type="button"
                        className={btnGhost}
                        onClick={() => setDrill(null)}
                     >
                        Close
                     </button>
                  </div>
               </div>
               <div className="max-h-96 overflow-auto">
                  <table className="w-full text-sm">
                     <thead className="sticky top-0 bg-slate-50 text-left text-xs uppercase text-slate-500">
                        <tr>
                           <th className="px-4 py-2.5">Candidate</th>
                           <th>Passport</th>
                           <th>Client</th>
                           <th>Requirement</th>
                           <th>Collar</th>
                           <th>Submitter</th>
                           <th>Status</th>
                           <th>Key Dates</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-100">
                        {drill.list.map((c) => {
                           const r = reqMap[c.requirementId];
                           const sub = submitterOf(c, agencies, recruiters);
                           return (
                              <tr key={c.id} className="hover:bg-slate-50">
                                 <td className="px-4 py-2.5">
                                    <Link
                                       href={`/requirements/${c.requirementId}`}
                                       className="font-medium text-indigo-600 hover:underline"
                                    >
                                       {c.name}
                                    </Link>
                                    <p className="text-xs text-slate-500">
                                       {c.phone}
                                    </p>
                                 </td>
                                 <td className="font-mono text-xs">
                                    {c.passportNo || "-"}
                                 </td>
                                 <td>{c.clientName || r?.clientName || "-"}</td>
                                 <td>{r?.title || c.requirementId}</td>
                                 <td>
                                    <Badge>
                                       {c.collarType || r?.collarType || "-"}
                                    </Badge>
                                 </td>
                                 <td className="text-xs">
                                    {sub.name}{" "}
                                    <span className="text-slate-400">
                                       ({sub.type === "internal" ? "Int" : "Ag"}
                                       )
                                    </span>
                                 </td>
                                 <td>
                                    <Badge>{c.status}</Badge>
                                 </td>
                                 <td className="text-xs text-slate-500">
                                    {c.interviewDate && (
                                       <div>
                                          Int:{" "}
                                          {c.interviewDate.replace("T", " ")}
                                       </div>
                                    )}
                                    {c.expectedJoiningDate && (
                                       <div>EJD: {c.expectedJoiningDate}</div>
                                    )}
                                    {c.travelDate && (
                                       <div>Travel: {c.travelDate}</div>
                                    )}
                                    {c.joinedDate && (
                                       <div>Joined: {c.joinedDate}</div>
                                    )}
                                    {!c.interviewDate &&
                                       !c.expectedJoiningDate &&
                                       !c.travelDate &&
                                       !c.joinedDate &&
                                       formatDateTime(c.createdAt)}
                                 </td>
                              </tr>
                           );
                        })}
                        {drill.list.length === 0 && (
                           <tr>
                              <td
                                 colSpan={8}
                                 className="p-6 text-center text-slate-500"
                              >
                                 No matching candidates.
                              </td>
                           </tr>
                        )}
                     </tbody>
                  </table>
               </div>
            </Card>
         )}

         {/* View Tabs */}
         <div className="flex flex-wrap gap-2">
            {tabBtn("overview", "15-Stage Pipeline & Requirements")}
            {isStaff && tabBtn("submitters", "Recruiter & Agency Matrix")}
            {tabBtn("clients", "Client & WC/BC Breakdown")}
            {tabBtn(
               "onboarding",
               `Onboarding & Mobilization (${summary.onboarding.length})`,
            )}
         </div>

         {tab === "overview" && (
            <div className="grid gap-6 lg:grid-cols-5">
               <Card className="p-5 lg:col-span-2">
                  <div className="mb-4 flex items-center justify-between">
                     <h2 className="font-semibold">
                        Pipeline Breakdown (Click any bar)
                     </h2>
                     <Link
                        href="/analytics"
                        className="text-sm text-indigo-600 hover:underline"
                     >
                        Funnel →
                     </Link>
                  </div>
                  <div className="space-y-2.5">
                     {STATUSES.map((s) => {
                        const count = summary.statusCounts[s] || 0;
                        return (
                           <button
                              key={s}
                              type="button"
                              onClick={() =>
                                 openDrill(
                                    `Status: ${s}`,
                                    filteredCands.filter((c) => c.status === s),
                                 )
                              }
                              className="block w-full text-left hover:opacity-85"
                           >
                              <div className="mb-1 flex justify-between text-xs">
                                 <span className="truncate pr-2 text-slate-700">
                                    {s}
                                 </span>
                                 <span className="font-semibold">{count}</span>
                              </div>
                              <div className="h-2 rounded-full bg-slate-100">
                                 <div
                                    className={`h-2 rounded-full ${BAR_COLORS[s] || "bg-slate-400"}`}
                                    style={{
                                       width: `${(count / maxStatusCount) * 100}%`,
                                    }}
                                 />
                              </div>
                           </button>
                        );
                     })}
                  </div>
               </Card>

               <Card className="lg:col-span-3">
                  <div className="flex items-center justify-between p-5 pb-3">
                     <h2 className="font-semibold">
                        Filtered Requirements ({filteredReqs.length})
                     </h2>
                     <Link
                        href="/requirements"
                        className="text-sm text-indigo-600 hover:underline"
                     >
                        View all →
                     </Link>
                  </div>
                  <div className="divide-y divide-slate-100">
                     {filteredReqs.slice(0, 8).map((r) => {
                        const rc = filteredCands.filter(
                           (c) => c.requirementId === r.id,
                        );
                        const joined = rc.filter(
                           (c) => c.status === "Joined",
                        ).length;
                        const progress = Math.min(
                           100,
                           (joined / (r.openings || 1)) * 100,
                        );
                        return (
                           <Link
                              key={r.id}
                              href={`/requirements/${r.id}`}
                              className="block px-5 py-4 transition hover:bg-slate-50"
                           >
                              <div className="flex items-start justify-between gap-3">
                                 <div>
                                    <div className="flex items-center gap-2">
                                       <p className="font-medium">{r.title}</p>
                                       <Badge>
                                          {r.collarType || r.category || "-"}
                                       </Badge>
                                    </div>
                                    <p className="text-sm text-slate-500">
                                       {r.clientName || "-"} ·{" "}
                                       {r.location || "No location"}
                                    </p>
                                 </div>
                                 <Badge>{r.status || "Open"}</Badge>
                              </div>
                              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                                 <div className="h-1.5 flex-1 rounded-full bg-slate-100">
                                    <div
                                       className="h-1.5 rounded-full bg-emerald-500"
                                       style={{ width: `${progress}%` }}
                                    />
                                 </div>
                                 <span>
                                    {joined}/{r.openings} joined
                                 </span>
                                 <span>· {rc.length} subs</span>
                                 <span>
                                    ·{" "}
                                    {
                                       rc.filter((c) =>
                                          STATUS_GROUPS.paperworks.includes(
                                             c.status,
                                          ),
                                       ).length
                                    }{" "}
                                    paperworks
                                 </span>
                              </div>
                           </Link>
                        );
                     })}
                     {filteredReqs.length === 0 && (
                        <p className="p-8 text-center text-sm text-slate-500">
                           No requirements match the selected filters.
                        </p>
                     )}
                  </div>
               </Card>
            </div>
         )}

         {tab === "submitters" && isStaff && (
            <Card className="overflow-x-auto">
               <div className="p-5 pb-3">
                  <h2 className="font-semibold">
                     Internal Recruiters & Agencies Performance (Click any count
                     to drill down)
                  </h2>
               </div>
               <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                     <tr>
                        <th className="px-5 py-3">Submitter</th>
                        <th>Type</th>
                        <th className="text-center">Assigned Reqs</th>
                        <th className="text-center">Submissions</th>
                        <th className="text-center">Interviews</th>
                        <th className="text-center">Paperworks</th>
                        <th className="text-center">Offer & Notice</th>
                        <th className="text-center">Mobilization</th>
                        <th className="text-center">Joined</th>
                        <th className="text-center">Dropped</th>
                        <th className="text-center">Join Rate</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                     {summary.submitterRows.map((row) => (
                        <tr
                           key={`${row.type}-${row.id}`}
                           className="hover:bg-slate-50"
                        >
                           <td className="px-5 py-3 font-medium">{row.name}</td>
                           <td>
                              <Badge>
                                 {row.type === "internal"
                                    ? "Internal"
                                    : "Agency"}
                              </Badge>
                           </td>
                           <td className="text-center">{row.assignedReqs}</td>
                           {[
                              ["Submissions", row.list],
                              [
                                 "Interviews",
                                 row.list.filter((c) =>
                                    STATUS_GROUPS.interviews.includes(c.status),
                                 ),
                              ],
                              [
                                 "Paperworks",
                                 row.list.filter((c) =>
                                    STATUS_GROUPS.paperworks.includes(c.status),
                                 ),
                              ],
                              [
                                 "Offer & Notice",
                                 row.list.filter((c) =>
                                    STATUS_GROUPS.offerNotice.includes(
                                       c.status,
                                    ),
                                 ),
                              ],
                              [
                                 "Mobilization",
                                 row.list.filter((c) =>
                                    STATUS_GROUPS.mobilization.includes(
                                       c.status,
                                    ),
                                 ),
                              ],
                              [
                                 "Joined",
                                 row.list.filter((c) => c.status === "Joined"),
                              ],
                              [
                                 "Dropped",
                                 row.list.filter((c) =>
                                    STATUS_GROUPS.dropped.includes(c.status),
                                 ),
                              ],
                           ].map(([lbl, subList]) => (
                              <td key={lbl} className="text-center">
                                 <button
                                    type="button"
                                    onClick={() =>
                                       openDrill(
                                          `${row.name} · ${lbl}`,
                                          subList,
                                       )
                                    }
                                    className="rounded px-2 py-0.5 font-medium text-indigo-600 hover:bg-indigo-50"
                                 >
                                    {subList.length}
                                 </button>
                              </td>
                           ))}
                           <td className="text-center font-medium">
                              {row.joinRate}
                           </td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </Card>
         )}

         {tab === "clients" && (
            <Card className="overflow-x-auto">
               <div className="p-5 pb-3">
                  <h2 className="font-semibold">Client & WC / BC Breakdown</h2>
               </div>
               <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                     <tr>
                        <th className="px-5 py-3">Client</th>
                        <th className="text-center">WC Reqs</th>
                        <th className="text-center">BC Reqs</th>
                        <th className="text-center">Openings</th>
                        <th className="text-center">Submissions</th>
                        <th className="text-center">Interviews</th>
                        <th className="text-center">Paperworks</th>
                        <th className="text-center">Onboarding</th>
                        <th className="text-center">Joined</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                     {summary.clientRows.map((cl) => (
                        <tr key={cl.id} className="hover:bg-slate-50">
                           <td className="px-5 py-3 font-medium">
                              <button
                                 type="button"
                                 className="text-indigo-600 hover:underline"
                                 onClick={() =>
                                    openDrill(
                                       `Client: ${cl.name}`,
                                       filteredCands.filter(
                                          (c) =>
                                             (c.clientId ||
                                                reqMap[c.requirementId]
                                                   ?.clientId) === cl.id,
                                       ),
                                    )
                                 }
                              >
                                 {cl.name}
                              </button>
                           </td>
                           <td className="text-center">{cl.wcReqs}</td>
                           <td className="text-center">{cl.bcReqs}</td>
                           <td className="text-center">{cl.openings}</td>
                           <td className="text-center">{cl.submissions}</td>
                           <td className="text-center">{cl.interviews}</td>
                           <td className="text-center">{cl.paperworks}</td>
                           <td className="text-center">{cl.mobilization}</td>
                           <td className="text-center font-medium text-emerald-700">
                              {cl.joined}
                           </td>
                        </tr>
                     ))}
                     {summary.clientRows.length === 0 && (
                        <tr>
                           <td
                              colSpan={9}
                              className="p-8 text-center text-slate-500"
                           >
                              No client data for selected filters.
                           </td>
                        </tr>
                     )}
                  </tbody>
               </table>
            </Card>
         )}

         {tab === "onboarding" && (
            <Card className="overflow-x-auto">
               <div className="flex items-center justify-between p-5 pb-3">
                  <h2 className="font-semibold">
                     Onboarding & Mobilization Tracker (Offer Accepted → Joined)
                  </h2>
                  <button
                     type="button"
                     className={btnGhost}
                     onClick={() =>
                        exportCandidatesExcel(
                           summary.onboarding,
                           reqs,
                           agencies,
                           recruiters,
                           "Onboarding_Tracker",
                        )
                     }
                  >
                     ⬇ Export Tracker
                  </button>
               </div>
               <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                     <tr>
                        <th className="px-5 py-3">Candidate</th>
                        <th>Passport</th>
                        <th>Client / Req</th>
                        <th>Collar</th>
                        <th>Submitter</th>
                        <th>Status</th>
                        <th>Expected Joining</th>
                        <th>Travel Date</th>
                        <th>Pickup / Visa</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                     {summary.onboarding.map((c) => {
                        const r = reqMap[c.requirementId];
                        const sub = submitterOf(c, agencies, recruiters);
                        return (
                           <tr key={c.id} className="hover:bg-slate-50">
                              <td className="px-5 py-3">
                                 <Link
                                    href={`/requirements/${c.requirementId}`}
                                    className="font-medium text-indigo-600 hover:underline"
                                 >
                                    {c.name}
                                 </Link>
                              </td>
                              <td className="font-mono text-xs">
                                 {c.passportNo || "-"}
                              </td>
                              <td>
                                 <p>{c.clientName || r?.clientName || "-"}</p>
                                 <p className="text-xs text-slate-500">
                                    {r?.title || c.requirementId}
                                 </p>
                              </td>
                              <td>
                                 <Badge>
                                    {c.collarType || r?.collarType || "-"}
                                 </Badge>
                              </td>
                              <td className="text-xs">{sub.name}</td>
                              <td>
                                 <Badge>{c.status}</Badge>
                              </td>
                              <td>{c.expectedJoiningDate || "-"}</td>
                              <td>{c.travelDate || "-"}</td>
                              <td className="text-xs text-slate-600">
                                 {c.pickupDetails ||
                                    c.visaRef ||
                                    c.ticketStatus ||
                                    "-"}
                              </td>
                           </tr>
                        );
                     })}
                     {summary.onboarding.length === 0 && (
                        <tr>
                           <td
                              colSpan={9}
                              className="p-8 text-center text-slate-500"
                           >
                              No candidates in onboarding / mobilization stages.
                           </td>
                        </tr>
                     )}
                  </tbody>
               </table>
            </Card>
         )}
      </AppShell>
   );
}
