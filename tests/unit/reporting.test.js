import { describe, it, expect } from "vitest";
import {
   DEFAULT_FILTERS,
   getDatePresetRange,
   filterRequirements,
   filterCandidates,
   buildSummary,
} from "../../lib/reporting";

const NOW = new Date(2026, 11, 25, 14, 0, 0); // Fri Dec 25 2026 14:00

const REQS = [
   {
      id: "r1",
      title: "Electrical Engineer",
      collarType: "WC",
      clientId: "simens",
      clientName: "Simens",
      openings: 3,
      agencyIds: ["cansun"],
      recruiterIds: ["mathew-pc"],
      createdAt: "2026-12-25T09:00:00",
   },
   {
      id: "r2",
      title: "Pipe Fitter",
      collarType: "BC",
      clientId: "baker-hughes",
      clientName: "Baker Hughes",
      openings: 5,
      agencyIds: ["hirelink"],
      recruiterIds: ["freedy-paulose"],
      createdAt: "2026-11-10T09:00:00",
   },
];

const CANDS = [
   {
      id: "c1",
      name: "Arun",
      passportNo: "P111111",
      requirementId: "r1",
      clientId: "simens",
      collarType: "WC",
      sourceType: "internal",
      recruiterId: "mathew-pc",
      submitterName: "Mathew PC",
      agencyId: "axxon",
      status: "Offer requested",
      createdAt: "2026-12-25T10:30:00",
      statusUpdatedAt: "2026-12-25T12:00:00",
      statusHistory: [
         { from: null, to: "Submission", at: "2026-12-25T10:30:00" },
         {
            from: "Submission",
            to: "Offer requested",
            at: "2026-12-25T12:00:00",
         },
      ],
   },
   {
      id: "c2",
      name: "Babu",
      passportNo: "P222222",
      requirementId: "r2",
      clientId: "baker-hughes",
      collarType: "BC",
      sourceType: "agency",
      agencyId: "hirelink",
      submitterName: "Hirelink",
      status: "Serving Notice Period",
      expectedJoiningDate: "2026-12-28",
      createdAt: "2026-11-15T10:00:00",
      statusUpdatedAt: "2026-12-24T15:00:00",
      statusHistory: [
         { from: null, to: "Submission", at: "2026-11-15T10:00:00" },
         {
            from: "Offer accepted",
            to: "Serving Notice Period",
            at: "2026-12-24T15:00:00",
         },
      ],
   },
];

describe("V2 reporting & date/time filters", () => {
   it("filters by Today, Week, Month, and Custom Date+Time", () => {
      const todayRes = filterCandidates(
         CANDS,
         REQS,
         { ...DEFAULT_FILTERS, period: "today", dateBasis: "createdAt" },
         NOW,
      );
      expect(todayRes.map((c) => c.id)).toEqual(["c1"]);

      const weekActivity = filterCandidates(
         CANDS,
         REQS,
         { ...DEFAULT_FILTERS, period: "week", dateBasis: "statusActivity" },
         NOW,
      );
      expect(weekActivity.map((c) => c.id)).toEqual(["c1", "c2"]);

      const customTime = filterCandidates(
         CANDS,
         REQS,
         {
            ...DEFAULT_FILTERS,
            period: "custom",
            dateBasis: "createdAt",
            from: "2026-12-25T10:00",
            to: "2026-12-25T11:00",
         },
         NOW,
      );
      expect(customTime.map((c) => c.id)).toEqual(["c1"]);

      const { fromMs, toMs } = getDatePresetRange("month", "", "", NOW);
      expect(new Date(fromMs).getMonth()).toBe(11);
      expect(new Date(toMs).getDate()).toBe(31);
   });

   it("filters by WC/BC, Client, Submitter, and Paperworks status group", () => {
      expect(
         filterRequirements(
            REQS,
            { ...DEFAULT_FILTERS, collarType: "BC" },
            NOW,
         ).map((r) => r.id),
      ).toEqual(["r2"]);

      expect(
         filterCandidates(
            CANDS,
            REQS,
            { ...DEFAULT_FILTERS, statusGroup: "paperworks" },
            NOW,
         ).map((c) => c.id),
      ).toEqual(["c1"]);

      expect(
         filterCandidates(
            CANDS,
            REQS,
            {
               ...DEFAULT_FILTERS,
               sourceType: "agency",
               submitterId: "hirelink",
            },
            NOW,
         ).map((c) => c.id),
      ).toEqual(["c2"]);
   });

   it("builds accurate KPIs, Submitter Matrix, Client Matrix, and Onboarding list", () => {
      const s = buildSummary(REQS, CANDS, {
         agencies: [{ id: "hirelink", name: "Hirelink" }],
         recruiters: [{ id: "mathew-pc", name: "Mathew PC" }],
         clients: [
            { id: "simens", name: "Simens" },
            { id: "baker-hughes", name: "Baker Hughes" },
         ],
      });

      expect(s.kpis.wcReqs).toBe(1);
      expect(s.kpis.bcReqs).toBe(1);
      expect(s.kpis.paperworksCount).toBe(1);
      expect(s.kpis.offerNoticeCount).toBe(1);
      expect(s.onboarding.map((c) => c.id)).toEqual(["c2"]);
      expect(s.submitterRows.find((r) => r.id === "mathew-pc").paperworks).toBe(
         1,
      );
      expect(s.clientRows.find((c) => c.id === "baker-hughes").bcReqs).toBe(1);
   });
});
