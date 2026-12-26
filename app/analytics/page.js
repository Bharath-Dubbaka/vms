"use client";
import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useUser } from "../../lib/useUser";
import { useData } from "../../lib/useData";
import {
   STATUSES,
   STATUS_GROUPS,
   COLLAR_TYPES,
   COLLAR_LABELS,
} from "../../lib/constants";
import {
   DEFAULT_FILTERS,
   filterRequirements,
   filterCandidates,
   buildSummary,
} from "../../lib/reporting";
import { exportFullReport } from "../../lib/exportExcel";
import AppShell from "../components/AppShell";
import {
   Card,
   Badge,
   FullLoader,
   BAR_COLORS,
   inputCls,
   btnGhost,
} from "../components/ui";

export default function Analytics() {
   const { user, profile, loading } = useUser();
   const { reqs, cands, clients, recruiters, agencies, ready } =
      useData(profile);
   const [filters, setFilters] = useState(DEFAULT_FILTERS);

   const [now, setNow] = useState(null);
   useEffect(() => {
      setNow(new Date());
   }, []);

   const fReqs = useMemo(
      () => filterRequirements(reqs, filters, now),
      [reqs, filters, now],
   );
   const fCands = useMemo(
      () => filterCandidates(cands, reqs, filters, now),
      [cands, reqs, filters, now],
   );
   const summary = useMemo(
      () => buildSummary(fReqs, fCands, { agencies, recruiters, clients }),
      [fReqs, fCands, agencies, recruiters, clients],
   );

   if (loading || !ready) return <FullLoader />;

   const max = Math.max(
      1,
      ...STATUSES.map((s) => summary.statusCounts[s] || 0),
   );

   const kpis = [
      ["Requirements", summary.kpis.totalReqs],
      ["WC / BC Reqs", `${summary.kpis.wcReqs} / ${summary.kpis.bcReqs}`],
      ["Submissions", summary.kpis.totalSubmissions],
      ["Paperworks (Offer Req)", summary.kpis.paperworksCount],
      ["Joined", summary.kpis.joinedCount],
      ["Join Rate", summary.kpis.joinRate],
   ];

   return (
      <AppShell
         user={user}
         profile={profile}
         title="Reports & Funnel"
         subtitle="WC vs BC hiring funnel, recruiter/agency conversion, and Excel export"
         actions={
            <button
               className={btnGhost}
               onClick={() =>
                  exportFullReport(
                     {
                        reqs: fReqs,
                        cands: fCands,
                        clients,
                        agencies,
                        recruiters,
                        filters,
                     },
                     "Axxon_Analytics_Report",
                  )
               }
            >
               ⬇ Export Excel (.xlsx)
            </button>
         }
      >
         <Card className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
            <select
               className={inputCls}
               value={filters.period}
               onChange={(e) =>
                  setFilters({ ...filters, period: e.target.value })
               }
            >
               <option value="all">All Time</option>
               <option value="today">Today</option>
               <option value="week">This Week</option>
               <option value="lastWeek">Last Week</option>
               <option value="month">This Month</option>
               <option value="lastMonth">Last Month</option>
            </select>
            <select
               className={inputCls}
               value={filters.dateBasis}
               onChange={(e) =>
                  setFilters({ ...filters, dateBasis: e.target.value })
               }
            >
               <option value="createdAt">Submission Date</option>
               <option value="statusActivity">Status Activity Date</option>
               <option value="expectedJoiningDate">Expected Joining</option>
               <option value="travelDate">Travel Date</option>
            </select>
            <select
               className={inputCls}
               value={filters.collarType}
               onChange={(e) =>
                  setFilters({ ...filters, collarType: e.target.value })
               }
            >
               <option value="all">All Collar (WC & BC)</option>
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
               <option value="all">All Clients</option>
               {clients.map((cl) => (
                  <option key={cl.id} value={cl.id}>
                     {cl.name}
                  </option>
               ))}
            </select>
            <button
               className={btnGhost}
               onClick={() => setFilters(DEFAULT_FILTERS)}
            >
               Reset
            </button>
         </Card>

         <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
            {kpis.map(([l, v]) => (
               <Card key={l} className="p-4">
                  <p className="text-xs text-slate-500">{l}</p>
                  <p className="mt-1 text-2xl font-semibold">{v}</p>
               </Card>
            ))}
         </div>

         <Card className="p-6">
            <h2 className="mb-5 font-semibold">
               Candidates across all 15 statuses
            </h2>
            <div className="grid gap-3 md:grid-cols-3">
               {STATUSES.map((s) => {
                  const count = summary.statusCounts[s] || 0;
                  return (
                     <div key={s} className="space-y-1">
                        <div className="flex justify-between text-xs">
                           <span className="truncate pr-2 text-slate-600">
                              {s}
                           </span>
                           <span className="font-semibold">{count}</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-slate-100">
                           <div
                              className={`h-2.5 rounded-full ${BAR_COLORS[s] || "bg-slate-400"}`}
                              style={{ width: `${(count / max) * 100}%` }}
                           />
                        </div>
                     </div>
                  );
               })}
            </div>
         </Card>

         <Card className="overflow-x-auto">
            <h2 className="p-5 pb-3 font-semibold">Per requirement</h2>
            <table className="w-full text-sm">
               <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                     <th className="px-5 py-3">Requirement</th>
                     <th>Client</th>
                     <th>Collar</th>
                     <th className="text-center">Openings</th>
                     <th className="text-center">Submitted</th>
                     <th className="text-center">Interviews</th>
                     <th className="text-center">Paperworks</th>
                     <th className="text-center">Onboarding</th>
                     <th className="text-center">Joined</th>
                     <th className="text-center">Dropped</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-slate-100">
                  {fReqs.map((r) => {
                     const rc = fCands.filter((c) => c.requirementId === r.id);
                     return (
                        <tr key={r.id} className="hover:bg-slate-50">
                           <td className="px-5 py-3">
                              <Link
                                 href={`/requirements/${r.id}`}
                                 className="font-medium text-indigo-600 hover:underline"
                              >
                                 {r.title}
                              </Link>
                           </td>
                           <td>{r.clientName || "-"}</td>
                           <td>
                              <Badge>{r.collarType || r.category || "-"}</Badge>
                           </td>
                           <td className="text-center">{r.openings}</td>
                           <td className="text-center">{rc.length}</td>
                           <td className="text-center">
                              {
                                 rc.filter((c) =>
                                    STATUS_GROUPS.interviews.includes(c.status),
                                 ).length
                              }
                           </td>
                           <td className="text-center">
                              {
                                 rc.filter((c) =>
                                    STATUS_GROUPS.paperworks.includes(c.status),
                                 ).length
                              }
                           </td>
                           <td className="text-center">
                              {
                                 rc.filter(
                                    (c) =>
                                       STATUS_GROUPS.offerNotice.includes(
                                          c.status,
                                       ) ||
                                       STATUS_GROUPS.mobilization.includes(
                                          c.status,
                                       ),
                                 ).length
                              }
                           </td>
                           <td className="text-center font-medium text-emerald-700">
                              {rc.filter((c) => c.status === "Joined").length}
                           </td>
                           <td className="text-center text-rose-600">
                              {
                                 rc.filter((c) =>
                                    STATUS_GROUPS.dropped.includes(c.status),
                                 ).length
                              }
                           </td>
                        </tr>
                     );
                  })}
               </tbody>
            </table>
         </Card>
      </AppShell>
   );
}
