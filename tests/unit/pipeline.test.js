import { describe, it, expect } from "vitest";
import {
   STATUSES,
   NEXT_STATUS,
   FINAL_STATUSES,
   BGV_UNLOCKED_STATUSES,
   STATUS_GROUPS,
} from "../../lib/constants";

describe("V2 15-stage recruitment pipeline", () => {
   it("contains all 15 expected statuses", () => {
      expect(STATUSES).toHaveLength(15);
      expect(STATUSES).toContain("Offer requested");
      expect(STATUSES).toContain("Serving Notice Period");
      expect(STATUSES).toContain("Backout / Dropped");
   });

   it("allows local candidates to skip mobilization steps to Joined", () => {
      expect(NEXT_STATUS["Offer accepted"]).toContain("Joined");
      expect(NEXT_STATUS["Serving Notice Period"]).toContain("Joined");
      expect(NEXT_STATUS["Visa Applied"]).toContain("Joined");
   });

   it("allows Backout / Dropped from every active stage", () => {
      const active = STATUSES.filter((s) => !FINAL_STATUSES.includes(s));
      active.forEach((s) => {
         expect(NEXT_STATUS[s]).toContain("Backout / Dropped");
      });
   });

   it("has zero transitions out of final statuses", () => {
      FINAL_STATUSES.forEach((s) => {
         expect(NEXT_STATUS[s]).toEqual([]);
      });
   });

   it("unlocks BGV documents for agencies before Offer accepted", () => {
      expect(BGV_UNLOCKED_STATUSES).not.toContain("Submission");
      expect(BGV_UNLOCKED_STATUSES).toContain("Interview requested");
      expect(BGV_UNLOCKED_STATUSES).toContain("Offer requested");
      expect(BGV_UNLOCKED_STATUSES).toContain("Offer accepted");
   });

   it("defines Paperworks specifically as Offer requested", () => {
      expect(STATUS_GROUPS.paperworks).toEqual(["Offer requested"]);
   });
});
