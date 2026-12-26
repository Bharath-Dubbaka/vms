import * as XLSX from "xlsx";
import { STATUSES, STATUS_GROUPS, INTERNAL_RECRUITERS } from "./constants";
import { buildSummary, formatDateTime, submitterOf } from "./reporting";

function autoCols(rows) {
   if (!rows.length) return [];
   const keys = Object.keys(rows[0]);
   return keys.map((k) => ({
      wch: Math.min(
         42,
         Math.max(
            k.length + 2,
            ...rows.map((r) => String(r[k] ?? "").length + 2),
         ),
      ),
   }));
}

function sheetFromJson(rows, emptyHeaders) {
   const safeRows = rows.length
      ? rows
      : [Object.fromEntries(emptyHeaders.map((h) => [h, ""]))];
   const ws = XLSX.utils.json_to_sheet(safeRows);
   ws["!cols"] = autoCols(safeRows);
   return ws;
}

export function mapCandidateRows(
   cands,
   reqs,
   agencies = [],
   recruiters = INTERNAL_RECRUITERS,
) {
   const reqMap = Object.fromEntries(reqs.map((r) => [r.id, r]));
   return cands.map((c) => {
      const r = reqMap[c.requirementId] || {};
      const sub = submitterOf(c, agencies, recruiters);
      return {
         "Candidate Name": c.name || "",
         "Passport No.": c.passportNo || "",
         Email: c.email || "",
         Phone: c.phone || "",
         Client: c.clientName || r.clientName || "-",
         Requirement: r.title || c.requirementId || "",
         "Collar Type": c.collarType || r.collarType || r.category || "-",
         "Submitted By Type":
            sub.type === "internal" ? "Internal Recruiter" : "Agency",
         "Recruiter / Agency": sub.name,
         Status: c.status || "",
         "Submitted At": formatDateTime(c.createdAt),
         "Last Status Update": formatDateTime(
            c.statusUpdatedAt || c.updatedAt || c.createdAt,
         ),
         "Interview Date": c.interviewDate || "-",
         "Interview Mode": c.interviewMode || "-",
         "Expected Salary": c.expectedSalary || "-",
         "Offered Salary": c.offeredSalary || "-",
         "Expected Joining Date": c.expectedJoiningDate || "-",
         "Visa Ref": c.visaRef || "-",
         "Ticket Status": c.ticketStatus || "-",
         "Travel Date": c.travelDate || "-",
         "Pickup Allocation": c.pickupDetails || "-",
         "Joined Date": c.joinedDate || "-",
         "Last Note": c.lastNote || "-",
      };
   });
}

export function mapRequirementRows(
   reqs,
   cands,
   agencies = [],
   recruiters = INTERNAL_RECRUITERS,
) {
   return reqs.map((r) => {
      const rc = cands.filter((c) => c.requirementId === r.id);
      const agNames = (r.agencyIds || [])
         .map((id) => agencies.find((a) => a.id === id)?.name || id)
         .join(", ");
      const recNames = (r.recruiterIds || [])
         .map((id) => recruiters.find((x) => x.id === id)?.name || id)
         .join(", ");
      return {
         Title: r.title || "",
         Client: r.clientName || "-",
         "Collar Type": r.collarType || r.category || "-",
         Location: r.location || "-",
         Openings: Number(r.openings || 0),
         Submissions: rc.length,
         Interviews: rc.filter((c) =>
            STATUS_GROUPS.interviews.includes(c.status),
         ).length,
         "Paperworks (Offer Requested)": rc.filter((c) =>
            STATUS_GROUPS.paperworks.includes(c.status),
         ).length,
         "Onboarding / Mobilization": rc.filter(
            (c) =>
               STATUS_GROUPS.offerNotice.includes(c.status) ||
               STATUS_GROUPS.mobilization.includes(c.status),
         ).length,
         Joined: rc.filter((c) => c.status === "Joined").length,
         "Closing Date": r.closingDate || "-",
         "Start Date": r.startDate || "-",
         "Assigned Agencies": agNames || "-",
         "Assigned Recruiters": recNames || "-",
         Status: r.status || "Open",
      };
   });
}

export function buildFullReportWorkbook({
   reqs = [],
   cands = [],
   clients = [],
   agencies = [],
   recruiters = INTERNAL_RECRUITERS,
   filters = {},
}) {
   const summary = buildSummary(reqs, cands, { agencies, recruiters, clients });
   const wb = XLSX.utils.book_new();

   // 1. Summary sheet
   const summaryRows = [
      { Metric: "Report Generated At", Value: new Date().toLocaleString() },
      { Metric: "Period Filter", Value: filters.period || "all" },
      { Metric: "Date Basis", Value: filters.dateBasis || "createdAt" },
      { Metric: "Collar Filter", Value: filters.collarType || "all" },
      { Metric: "Total Requirements", Value: summary.kpis.totalReqs },
      { Metric: "White Collar (WC) Reqs", Value: summary.kpis.wcReqs },
      { Metric: "Blue Collar (BC) Reqs", Value: summary.kpis.bcReqs },
      { Metric: "Total Openings", Value: summary.kpis.totalOpenings },
      { Metric: "Total Submissions", Value: summary.kpis.totalSubmissions },
      { Metric: "Active Interviews", Value: summary.kpis.interviewsCount },
      {
         Metric: "Paperworks (Offer Requested)",
         Value: summary.kpis.paperworksCount,
      },
      {
         Metric: "Offer Accepted & Notice",
         Value: summary.kpis.offerNoticeCount,
      },
      {
         Metric: "Mobilization (Visa/Ticket/Travel/Pickup)",
         Value: summary.kpis.mobilizationCount,
      },
      { Metric: "Joined", Value: summary.kpis.joinedCount },
      {
         Metric: "Rejected / Declined / Backout",
         Value: summary.kpis.droppedCount,
      },
      { Metric: "Join Rate", Value: summary.kpis.joinRate },
      ...STATUSES.map((s) => ({
         Metric: `Status: ${s}`,
         Value: summary.statusCounts[s] || 0,
      })),
   ];
   XLSX.utils.book_append_sheet(
      wb,
      sheetFromJson(summaryRows, ["Metric", "Value"]),
      "Summary",
   );

   // 2. Candidates sheet
   const candRows = mapCandidateRows(cands, reqs, agencies, recruiters);
   XLSX.utils.book_append_sheet(
      wb,
      sheetFromJson(candRows, ["Candidate Name", "Passport No.", "Status"]),
      "Candidates",
   );

   // 3. Onboarding Tracker sheet
   const onbRows = mapCandidateRows(
      summary.onboarding,
      reqs,
      agencies,
      recruiters,
   );
   XLSX.utils.book_append_sheet(
      wb,
      sheetFromJson(onbRows, [
         "Candidate Name",
         "Passport No.",
         "Status",
         "Expected Joining Date",
         "Travel Date",
      ]),
      "Onboarding Tracker",
   );

   // 4. Recruiter & Agency Performance
   const perfRows = summary.submitterRows.map((r) => ({
      Name: r.name,
      Type: r.type === "internal" ? "Internal Recruiter" : "Agency",
      "Assigned Reqs": r.assignedReqs,
      Submissions: r.submissions,
      Interviews: r.interviews,
      "Paperworks (Offer Req)": r.paperworks,
      "Offer Accepted & Notice": r.offerNotice,
      Mobilization: r.mobilization,
      Joined: r.joined,
      "Rejected / Dropped": r.dropped,
      "Join Rate": r.joinRate,
   }));
   XLSX.utils.book_append_sheet(
      wb,
      sheetFromJson(perfRows, ["Name", "Type", "Submissions"]),
      "Recruiter & Agency Perf",
   );

   // 5. Client & WC-BC Summary
   const clientRows = summary.clientRows.map((c) => ({
      Client: c.name,
      "WC Reqs": c.wcReqs,
      "BC Reqs": c.bcReqs,
      Openings: c.openings,
      Submissions: c.submissions,
      Interviews: c.interviews,
      Paperworks: c.paperworks,
      "Onboarding / Mobilization": c.mobilization,
      Joined: c.joined,
   }));
   XLSX.utils.book_append_sheet(
      wb,
      sheetFromJson(clientRows, ["Client", "WC Reqs", "BC Reqs"]),
      "Client & WC-BC",
   );

   // 6. Requirements sheet
   const reqRows = mapRequirementRows(reqs, cands, agencies, recruiters);
   XLSX.utils.book_append_sheet(
      wb,
      sheetFromJson(reqRows, ["Title", "Client", "Collar Type"]),
      "Requirements",
   );

   return wb;
}

export function downloadWorkbook(wb, filename) {
   XLSX.writeFileXLSX(wb, filename);
}

export function exportFullReport(params, prefix = "Axxon_VMS_Report") {
   const wb = buildFullReportWorkbook(params);
   const stamp = new Date().toISOString().slice(0, 10);
   downloadWorkbook(wb, `${prefix}_${stamp}.xlsx`);
}

export function exportCandidatesExcel(
   cands,
   reqs,
   agencies,
   recruiters,
   prefix = "Candidates",
) {
   const wb = XLSX.utils.book_new();
   const rows = mapCandidateRows(cands, reqs, agencies, recruiters);
   XLSX.utils.book_append_sheet(
      wb,
      sheetFromJson(rows, ["Candidate Name", "Passport No.", "Status"]),
      "Candidates",
   );
   const stamp = new Date().toISOString().slice(0, 10);
   downloadWorkbook(wb, `${prefix}_${stamp}.xlsx`);
}

export function exportRequirementsExcel(
   reqs,
   cands,
   agencies,
   recruiters,
   prefix = "Requirements",
) {
   const wb = XLSX.utils.book_new();
   const rows = mapRequirementRows(reqs, cands, agencies, recruiters);
   XLSX.utils.book_append_sheet(
      wb,
      sheetFromJson(rows, ["Title", "Client", "Collar Type"]),
      "Requirements",
   );
   const stamp = new Date().toISOString().slice(0, 10);
   downloadWorkbook(wb, `${prefix}_${stamp}.xlsx`);
}

export function exportAgenciesExcel(
   agencies,
   assigns,
   cands,
   prefix = "Agencies",
) {
   const wb = XLSX.utils.book_new();
   const rows = agencies.map((v) => {
      const aa = assigns.filter((x) => x.agencyId === v.id);
      const vc = cands.filter((c) => c.agencyId === v.id);
      const joined = vc.filter((c) => c.status === "Joined").length;
      return {
         Agency: v.name,
         Slug: v.id,
         "Login Email": v.loginEmail || "Not created",
         "License No.": v.licenseNo || "-",
         "License Expiry": v.licenseExpiry || "-",
         "Agreement Date": v.agreementDate || "-",
         "Agreement Expiry": v.agreementExpiry || "-",
         Invited: aa.length,
         Accepted: aa.filter((x) => x.status === "Accepted").length,
         Denied: aa.filter((x) => x.status === "Denied").length,
         Pending: aa.filter((x) => x.status === "Invited").length,
         Submitted: vc.length,
         Joined: joined,
         "Join Rate": vc.length
            ? Math.round((joined / vc.length) * 100) + "%"
            : "0%",
      };
   });
   XLSX.utils.book_append_sheet(
      wb,
      sheetFromJson(rows, ["Agency", "Submitted", "Joined"]),
      "Agencies",
   );
   const stamp = new Date().toISOString().slice(0, 10);
   downloadWorkbook(wb, `${prefix}_${stamp}.xlsx`);
}
