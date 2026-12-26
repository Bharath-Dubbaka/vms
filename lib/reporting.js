import { STATUSES, STATUS_GROUPS, INTERNAL_RECRUITERS } from "./constants";

export function toMillis(val) {
   if (!val) return null;
   if (typeof val === "number") return val;
   if (val instanceof Date) return val.getTime();
   if (typeof val.toDate === "function") return val.toDate().getTime();
   if (typeof val.seconds === "number") return val.seconds * 1000;
   if (typeof val === "string") {
      // Date-only YYYY-MM-DD -> local start of day
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
         const [y, m, d] = val.split("-").map(Number);
         return new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
      }
      const parsed = new Date(val).getTime();
      return Number.isNaN(parsed) ? null : parsed;
   }
   return null;
}

export function formatDateTime(val) {
   const ms = toMillis(val);
   if (!ms) return "-";
   return new Date(ms).toLocaleString();
}

export function formatDateOnly(val) {
   if (!val) return "-";
   if (typeof val === "string" && /^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
   const ms = toMillis(val);
   if (!ms) return "-";
   return new Date(ms).toISOString().slice(0, 10);
}

export function getDatePresetRange(
   preset,
   customFrom = "",
   customTo = "",
   now = null,
) {
   if (!preset || preset === "all") return { fromMs: null, toMs: null };

   if (preset === "custom") {
      const fromMs = customFrom ? toMillis(customFrom) : null;
      let toMs = customTo ? toMillis(customTo) : null;
      if (toMs && /^\d{4}-\d{2}-\d{2}$/.test(customTo)) {
         toMs += 24 * 60 * 60 * 1000 - 1;
      }
      return { fromMs, toMs };
   }

   const refNow = now || new Date();
   const y = refNow.getFullYear();
   const m = refNow.getMonth();
   const d = refNow.getDate();

   if (preset === "today") {
      return {
         fromMs: new Date(y, m, d, 0, 0, 0, 0).getTime(),
         toMs: new Date(y, m, d, 23, 59, 59, 999).getTime(),
      };
   }

   if (preset === "week") {
      const day = refNow.getDay();
      const diffToMon = day === 0 ? -6 : 1 - day;
      const start = new Date(y, m, d + diffToMon, 0, 0, 0, 0);
      const end = new Date(
         start.getFullYear(),
         start.getMonth(),
         start.getDate() + 6,
         23,
         59,
         59,
         999,
      );
      return { fromMs: start.getTime(), toMs: end.getTime() };
   }

   if (preset === "lastWeek") {
      const day = refNow.getDay();
      const diffToMon = day === 0 ? -6 : 1 - day;
      const start = new Date(y, m, d + diffToMon - 7, 0, 0, 0, 0);
      const end = new Date(
         start.getFullYear(),
         start.getMonth(),
         start.getDate() + 6,
         23,
         59,
         59,
         999,
      );
      return { fromMs: start.getTime(), toMs: end.getTime() };
   }

   if (preset === "month") {
      return {
         fromMs: new Date(y, m, 1, 0, 0, 0, 0).getTime(),
         toMs: new Date(y, m + 1, 0, 23, 59, 59, 999).getTime(),
      };
   }

   if (preset === "lastMonth") {
      return {
         fromMs: new Date(y, m - 1, 1, 0, 0, 0, 0).getTime(),
         toMs: new Date(y, m, 0, 23, 59, 59, 999).getTime(),
      };
   }

   return { fromMs: null, toMs: null };
}

export function inRange(ms, fromMs, toMs) {
   if (fromMs == null && toMs == null) return true;
   if (ms == null) return false;
   if (fromMs != null && ms < fromMs) return false;
   if (toMs != null && ms > toMs) return false;
   return true;
}

export function matchesCandidateDate(
   cand,
   dateBasis,
   fromMs,
   toMs,
   targetStatus = "all",
) {
   if (fromMs == null && toMs == null) return true;

   if (dateBasis === "statusActivity") {
      const hist = Array.isArray(cand.statusHistory) ? cand.statusHistory : [];
      if (hist.length > 0) {
         return hist.some((h) => {
            if (
               targetStatus !== "all" &&
               h.to !== targetStatus &&
               h.status !== targetStatus
            ) {
               return false;
            }
            return inRange(toMillis(h.at), fromMs, toMs);
         });
      }
      return inRange(
         toMillis(cand.statusUpdatedAt || cand.updatedAt || cand.createdAt),
         fromMs,
         toMs,
      );
   }

   if (dateBasis === "updatedAt") {
      return inRange(
         toMillis(cand.statusUpdatedAt || cand.updatedAt || cand.createdAt),
         fromMs,
         toMs,
      );
   }
   if (dateBasis === "interviewDate") {
      return inRange(toMillis(cand.interviewDate), fromMs, toMs);
   }
   if (dateBasis === "expectedJoiningDate") {
      return inRange(toMillis(cand.expectedJoiningDate), fromMs, toMs);
   }
   if (dateBasis === "travelDate") {
      return inRange(toMillis(cand.travelDate), fromMs, toMs);
   }
   if (dateBasis === "joinedDate") {
      return inRange(toMillis(cand.joinedDate), fromMs, toMs);
   }

   // Default: createdAt / submission date
   return inRange(toMillis(cand.createdAt), fromMs, toMs);
}

export const DEFAULT_FILTERS = {
   period: "all",
   from: "",
   to: "",
   dateBasis: "createdAt",
   collarType: "all",
   clientId: "all",
   requirementId: "all",
   sourceType: "all", // all | internal | agency
   submitterId: "all", // recruiterId or agencyId
   statusGroup: "all",
   status: "all",
   search: "",
};

export function submitterOf(
   cand,
   agencies = [],
   recruiters = INTERNAL_RECRUITERS,
) {
   if (cand.sourceType === "internal" || cand.recruiterId) {
      const r = recruiters.find((x) => x.id === cand.recruiterId);
      return {
         type: "internal",
         id: cand.recruiterId || "rajesh-bhupathi",
         name: cand.submitterName || r?.name || cand.recruiterId || "Internal",
      };
   }
   const a = agencies.find((x) => x.id === cand.agencyId);
   return {
      type: "agency",
      id: cand.agencyId || "unknown",
      name: cand.submitterName || a?.name || cand.agencyId || "Agency",
   };
}

export function filterRequirements(
   reqs,
   filters = DEFAULT_FILTERS,
   now = new Date(),
) {
   const { fromMs, toMs } = getDatePresetRange(
      filters.period,
      filters.from,
      filters.to,
      now,
   );
   const q = (filters.search || "").trim().toLowerCase();

   return reqs.filter((r) => {
      const collar = r.collarType || r.category || "";
      if (filters.collarType !== "all" && collar !== filters.collarType)
         return false;
      if (filters.clientId !== "all" && r.clientId !== filters.clientId)
         return false;
      if (filters.requirementId !== "all" && r.id !== filters.requirementId)
         return false;

      if (filters.sourceType === "internal" && !(r.recruiterIds || []).length)
         return false;
      if (filters.sourceType === "agency" && !(r.agencyIds || []).length)
         return false;
      if (filters.submitterId !== "all") {
         const inAg = (r.agencyIds || []).includes(filters.submitterId);
         const inRec = (r.recruiterIds || []).includes(filters.submitterId);
         if (!inAg && !inRec) return false;
      }

      if (fromMs != null || toMs != null) {
         const ms =
            filters.dateBasis === "closingDate"
               ? toMillis(r.closingDate)
               : toMillis(r.createdAt);
         if (!inRange(ms, fromMs, toMs)) return false;
      }

      if (q) {
         const text =
            `${r.title || ""} ${r.clientName || ""} ${r.location || ""} ${collar}`.toLowerCase();
         if (!text.includes(q)) return false;
      }

      return true;
   });
}

export function filterCandidates(
   cands,
   reqs,
   filters = DEFAULT_FILTERS,
   now = null,
) {
   const reqMap = Object.fromEntries(reqs.map((r) => [r.id, r]));
   const { fromMs, toMs } = getDatePresetRange(
      filters.period,
      filters.from,
      filters.to,
      now,
   );
   const q = (filters.search || "").trim().toLowerCase();
   const allowedGroup =
      filters.statusGroup && filters.statusGroup !== "all"
         ? STATUS_GROUPS[filters.statusGroup] || STATUSES
         : null;

   return cands.filter((c) => {
      const r = reqMap[c.requirementId];
      const collar = c.collarType || r?.collarType || r?.category || "";
      const clientId = c.clientId || r?.clientId || "";

      if (filters.collarType !== "all" && collar !== filters.collarType)
         return false;
      if (filters.clientId !== "all" && clientId !== filters.clientId)
         return false;
      if (
         filters.requirementId !== "all" &&
         c.requirementId !== filters.requirementId
      )
         return false;

      const isInternal = c.sourceType === "internal" || !!c.recruiterId;
      if (filters.sourceType === "internal" && !isInternal) return false;
      if (filters.sourceType === "agency" && isInternal) return false;

      if (filters.submitterId !== "all") {
         const sid = isInternal ? c.recruiterId : c.agencyId;
         if (sid !== filters.submitterId) return false;
      }

      if (allowedGroup && !allowedGroup.includes(c.status)) return false;
      if (filters.status !== "all" && c.status !== filters.status) return false;

      if (
         !matchesCandidateDate(
            c,
            filters.dateBasis,
            fromMs,
            toMs,
            filters.status,
         )
      ) {
         return false;
      }

      if (q) {
         const text = [
            c.name,
            c.passportNo,
            c.phone,
            c.email,
            c.submitterName,
            c.agencyId,
            c.recruiterId,
            c.status,
            r?.title,
            r?.clientName,
         ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
         if (!text.includes(q)) return false;
      }

      return true;
   });
}

export function buildSummary(
   reqs,
   cands,
   { agencies = [], recruiters = INTERNAL_RECRUITERS, clients = [] } = {},
) {
   const inGroup = (c, g) => (STATUS_GROUPS[g] || []).includes(c.status);

   const statusCounts = Object.fromEntries(STATUSES.map((s) => [s, 0]));
   cands.forEach((c) => {
      if (statusCounts[c.status] !== undefined) statusCounts[c.status] += 1;
   });

   const wcReqs = reqs.filter(
      (r) => (r.collarType || r.category) === "WC",
   ).length;
   const bcReqs = reqs.filter(
      (r) => (r.collarType || r.category) === "BC",
   ).length;
   const totalOpenings = reqs.reduce(
      (sum, r) => sum + Number(r.openings || 0),
      0,
   );

   const interviewsCount = cands.filter((c) => inGroup(c, "interviews")).length;
   const paperworksCount = cands.filter((c) => inGroup(c, "paperworks")).length;
   const offerNoticeCount = cands.filter((c) =>
      inGroup(c, "offerNotice"),
   ).length;
   const mobilizationCount = cands.filter((c) =>
      inGroup(c, "mobilization"),
   ).length;
   const joinedCount = cands.filter((c) => inGroup(c, "joined")).length;
   const droppedCount = cands.filter((c) => inGroup(c, "dropped")).length;

   const total = cands.length;
   const pctNum = (n, d) => (d ? Math.round((n / d) * 100) + "%" : "0%");

   // Submitter performance rows (Internal Recruiters + Agencies)
   const submitterRows = [
      ...recruiters.map((r) => ({
         id: r.id,
         name: r.name,
         type: "internal",
         assignedReqs: reqs.filter((req) =>
            (req.recruiterIds || []).includes(r.id),
         ).length,
         list: cands.filter(
            (c) =>
               (c.sourceType === "internal" || !!c.recruiterId) &&
               c.recruiterId === r.id,
         ),
      })),
      ...agencies.map((a) => ({
         id: a.id,
         name: a.name,
         type: "agency",
         assignedReqs: reqs.filter((req) =>
            (req.agencyIds || []).includes(a.id),
         ).length,
         list: cands.filter(
            (c) =>
               c.sourceType !== "internal" &&
               !c.recruiterId &&
               c.agencyId === a.id,
         ),
      })),
   ].map((row) => {
      const joined = row.list.filter((c) => inGroup(c, "joined")).length;
      return {
         ...row,
         submissions: row.list.length,
         interviews: row.list.filter((c) => inGroup(c, "interviews")).length,
         paperworks: row.list.filter((c) => inGroup(c, "paperworks")).length,
         offerNotice: row.list.filter((c) => inGroup(c, "offerNotice")).length,
         mobilization: row.list.filter((c) => inGroup(c, "mobilization"))
            .length,
         joined,
         dropped: row.list.filter((c) => inGroup(c, "dropped")).length,
         joinRate: pctNum(joined, row.list.length),
      };
   });

   // Client & WC/BC rows
   const reqMap = Object.fromEntries(reqs.map((r) => [r.id, r]));
   const clientIds = Array.from(
      new Set([
         ...clients.map((c) => c.id),
         ...reqs.map((r) => r.clientId).filter(Boolean),
      ]),
   );
   const clientRows = clientIds
      .map((cid) => {
         const cl = clients.find((x) => x.id === cid);
         const creqs = reqs.filter((r) => r.clientId === cid);
         const ccands = cands.filter(
            (c) => (c.clientId || reqMap[c.requirementId]?.clientId) === cid,
         );
         const joined = ccands.filter((c) => inGroup(c, "joined")).length;
         return {
            id: cid,
            name: cl?.name || creqs[0]?.clientName || cid,
            wcReqs: creqs.filter((r) => (r.collarType || r.category) === "WC")
               .length,
            bcReqs: creqs.filter((r) => (r.collarType || r.category) === "BC")
               .length,
            openings: creqs.reduce((s, r) => s + Number(r.openings || 0), 0),
            submissions: ccands.length,
            interviews: ccands.filter((c) => inGroup(c, "interviews")).length,
            paperworks: ccands.filter((c) => inGroup(c, "paperworks")).length,
            mobilization: ccands.filter(
               (c) => inGroup(c, "offerNotice") || inGroup(c, "mobilization"),
            ).length,
            joined,
         };
      })
      .filter((row) => row.wcReqs + row.bcReqs + row.submissions > 0);

   // Onboarding tracker (Offer accepted -> Joined)
   const onboarding = cands
      .filter((c) => inGroup(c, "onboardingAll"))
      .sort((a, b) => {
         const da = a.expectedJoiningDate || a.travelDate || "9999-12-31";
         const db = b.expectedJoiningDate || b.travelDate || "9999-12-31";
         return da.localeCompare(db);
      });

   return {
      kpis: {
         totalReqs: reqs.length,
         wcReqs,
         bcReqs,
         totalOpenings,
         totalSubmissions: total,
         interviewsCount,
         paperworksCount,
         offerNoticeCount,
         mobilizationCount,
         joinedCount,
         droppedCount,
         joinRate: pctNum(joinedCount, total),
         interviewRate: pctNum(
            interviewsCount +
               paperworksCount +
               offerNoticeCount +
               mobilizationCount +
               joinedCount,
            total,
         ),
      },
      statusCounts,
      submitterRows,
      clientRows,
      onboarding,
   };
}
