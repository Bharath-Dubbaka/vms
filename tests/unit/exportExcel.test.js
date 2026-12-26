import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx";
import { buildFullReportWorkbook } from "../../lib/exportExcel";

describe("V2 Excel (.xlsx) report export", () => {
   it("generates all 6 sheets with proper columns and data", () => {
      const wb = buildFullReportWorkbook({
         reqs: [
            {
               id: "r1",
               title: "HVAC Technician",
               collarType: "BC",
               clientId: "simens",
               clientName: "Simens",
               openings: 4,
               agencyIds: ["cansun"],
               recruiterIds: ["mathew-pc"],
            },
         ],
         cands: [
            {
               id: "c1",
               name: "Suresh Babu",
               passportNo: "M998877",
               email: "suresh@example.com",
               phone: "+91 9000000001",
               requirementId: "r1",
               clientId: "simens",
               clientName: "Simens",
               collarType: "BC",
               sourceType: "internal",
               recruiterId: "mathew-pc",
               submitterName: "Mathew PC",
               status: "Serving Notice Period",
               expectedJoiningDate: "2027-01-15",
            },
         ],
         clients: [{ id: "simens", name: "Simens" }],
         agencies: [{ id: "cansun", name: "Cansun" }],
         recruiters: [{ id: "mathew-pc", name: "Mathew PC" }],
         filters: { period: "month", collarType: "BC" },
      });

      expect(wb.SheetNames).toEqual([
         "Summary",
         "Candidates",
         "Onboarding Tracker",
         "Recruiter & Agency Perf",
         "Client & WC-BC",
         "Requirements",
      ]);

      const candRows = XLSX.utils.sheet_to_json(wb.Sheets["Candidates"]);
      expect(candRows[0]["Candidate Name"]).toBe("Suresh Babu");
      expect(candRows[0]["Passport No."]).toBe("M998877");
      expect(candRows[0]["Collar Type"]).toBe("BC");
      expect(candRows[0]["Expected Joining Date"]).toBe("2027-01-15");

      const onbRows = XLSX.utils.sheet_to_json(wb.Sheets["Onboarding Tracker"]);
      expect(onbRows).toHaveLength(1);
   });
});
