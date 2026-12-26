// 1. **Run V2 Master Seed** (Axxon + 9 Clients + 4 Internal Recruiters + 6 Approved V2 Agencies, and deletes old V1 seeded agencies).
// 2. **Clean V2 Data Reset** (wipes old V1 requirements, candidates, dedupe docs so you start completely clean).
// 3. **Seed Realistic Sample V2 Data** (optional—creates 4 WC/BC requirements and 16 candidates across all statuses/dates/recruiters/agencies so you can verify dashboard drill-downs & Excel exports immediately).

"use client";
import { useState } from "react";
import {
   collection,
   doc,
   getDocs,
   query,
   where,
   setDoc,
   writeBatch,
   serverTimestamp,
} from "firebase/firestore";
import { db } from "../../../lib/firebase";
import { useUser } from "../../../lib/useUser";
import {
   DEFAULT_CLIENTS,
   INTERNAL_RECRUITERS,
   V2_AGENCIES,
} from "../../../lib/constants";
import AppShell from "../../components/AppShell";
import { Card, FullLoader, btnPrimary, btnGhost } from "../../components/ui";

function dummyAgency(i, slug) {
   const m = String((i % 9) + 1).padStart(2, "0");
   return {
      licenseNo: `LIC-2026-${String(i + 1).padStart(3, "0")}`,
      licenseExpiry: `2027-${m}-28`,
      agreementDate: `2026-${m}-15`,
      agreementExpiry: `2027-${m}-14`,
      spocs: [
         {
            name: `SPOC ${i + 1}`,
            designation: "Account Manager",
            email: `spoc.${slug}@example.com`,
            phone: `+91 90000 0${String(i + 1).padStart(4, "0")}`,
         },
      ],
   };
}

export default function Seed() {
   const { user, profile, loading } = useUser();
   const [msg, setMsg] = useState("");
   const [busy, setBusy] = useState(false);

   async function runMasterSeed() {
      setBusy(true);
      setMsg("Seeding V2 master data...");
      try {
         await setDoc(
            doc(db, "companies", "axxon"),
            { name: "Axxon", type: "staffing", createdAt: serverTimestamp() },
            { merge: true },
         );

         // Remove old V1 seeded agencies that are not in V2_AGENCIES
         const v2Slugs = new Set(V2_AGENCIES.map(([s]) => s));
         const existingCompanies = await getDocs(collection(db, "companies"));
         const delBatch = writeBatch(db);
         existingCompanies.docs.forEach((d) => {
            const data = d.data();
            if (
               (data.type === "agency" || data.type === "vendor") &&
               data.seeded &&
               !v2Slugs.has(d.id)
            ) {
               delBatch.delete(d.ref);
            }
         });
         await delBatch.commit();

         for (const cl of DEFAULT_CLIENTS) {
            await setDoc(
               doc(db, "clients", cl.id),
               { ...cl, seeded: true, createdAt: serverTimestamp() },
               { merge: true },
            );
         }

         for (const rec of INTERNAL_RECRUITERS) {
            await setDoc(
               doc(db, "recruiters", rec.id),
               { ...rec, seeded: true, createdAt: serverTimestamp() },
               { merge: true },
            );
         }

         for (let i = 0; i < V2_AGENCIES.length; i++) {
            const [slug, name] = V2_AGENCIES[i];
            await setDoc(
               doc(db, "companies", slug),
               {
                  name,
                  type: "agency",
                  status: "approved",
                  seeded: true,
                  ...dummyAgency(i, slug),
                  createdAt: serverTimestamp(),
               },
               { merge: true },
            );
         }

         setMsg(
            `Done! Seeded Axxon, ${DEFAULT_CLIENTS.length} clients, ${INTERNAL_RECRUITERS.length} internal recruiters, and ${V2_AGENCIES.length} approved V2 agencies.`,
         );
      } catch (e) {
         setMsg("Failed: " + e.message);
      }
      setBusy(false);
   }

   async function cleanResetData() {
      if (
         !window.confirm(
            "This deletes ALL requirements, candidates, and dedupe keys (keeping companies, clients, recruiters, users). Continue?",
         )
      )
         return;
      setBusy(true);
      setMsg("Cleaning old requirements, candidates & dedupe...");
      try {
         const reqs = await getDocs(
            query(
               collection(db, "requirements"),
               where("companyId", "==", profile.companyId),
            ),
         );
         for (const r of reqs.docs) {
            const b = writeBatch(db);
            const assigns = await getDocs(
               collection(db, "requirements", r.id, "assignments"),
            );
            assigns.docs.forEach((a) => b.delete(a.ref));
            const priv = await getDocs(
               collection(db, "requirements", r.id, "private"),
            );
            priv.docs.forEach((p) => b.delete(p.ref));
            b.delete(r.ref);
            await b.commit();
         }

         const cands = await getDocs(
            query(
               collection(db, "candidates"),
               where("companyId", "==", profile.companyId),
            ),
         );
         for (const c of cands.docs) {
            const b = writeBatch(db);
            const ups = await getDocs(
               collection(db, "candidates", c.id, "updates"),
            );
            ups.docs.forEach((u) => b.delete(u.ref));
            const docs = await getDocs(
               collection(db, "candidates", c.id, "documents"),
            );
            docs.docs.forEach((d) => b.delete(d.ref));
            b.delete(c.ref);
            await b.commit();
         }

         const dedupes = await getDocs(collection(db, "dedupe"));
         for (let i = 0; i < dedupes.docs.length; i += 400) {
            const dbatch = writeBatch(db);
            dedupes.docs.slice(i, i + 400).forEach((d) => dbatch.delete(d.ref));
            await dbatch.commit();
         }

         setMsg(
            "Clean slate ready! All old requirements and candidates removed.",
         );
      } catch (e) {
         setMsg("Reset failed: " + e.message);
      }
      setBusy(false);
   }

   async function removeOldNonV2Agencies() {
      const v2Slugs = new Set(V2_AGENCIES.map(([s]) => s));
      const snap = await getDocs(collection(db, "companies"));
      const oldDocs = snap.docs.filter((d) => {
         const data = d.data();
         return (
            (data.type === "agency" || data.type === "vendor") &&
            !v2Slugs.has(d.id)
         );
      });
      if (oldDocs.length === 0) {
         setMsg("Only the 6 V2 agencies exist—no old test agencies found.");
         return;
      }
      const names = oldDocs.map((d) => d.data().name || d.id).join(", ");
      if (
         !window.confirm(
            `Remove these ${oldDocs.length} old/test agencies from the agency list?\n\n${names}`,
         )
      )
         return;

      setBusy(true);
      try {
         const b = writeBatch(db);
         oldDocs.forEach((d) => b.delete(d.ref));
         await b.commit();
         setMsg(`Removed ${oldDocs.length} old/test agencies: ${names}`);
      } catch (e) {
         setMsg("Cleanup failed: " + e.message);
      }
      setBusy(false);
   }

   async function seedSampleActivity() {
      setBusy(true);
      setMsg("Creating sample V2 requirements and candidates...");
      try {
         const now = new Date();
         const iso = (daysOffset) =>
            new Date(now.getTime() + daysOffset * 86400000).toISOString();
         const dateOnly = (daysOffset) => iso(daysOffset).slice(0, 10);

         const sampleReqs = [
            {
               id: "sample-wc-simens",
               title: "Senior Electrical Engineer",
               collarType: "WC",
               clientId: "simens",
               clientName: "Simens",
               location: "Abu Dhabi",
               openings: 4,
               commission: 8.33,
               closingDate: dateOnly(30),
               startDate: dateOnly(45),
               inviteDeadline: dateOnly(7),
               slotsPerAgency: 5,
               agencyIds: ["cansun", "hirelink"],
               recruiterIds: ["mathew-pc", "rajesh-bhupathi"],
               description:
                  "HV substation commissioning and maintenance engineer.",
            },
            {
               id: "sample-bc-baker",
               title: "Pipe Fitter & Welder",
               collarType: "BC",
               clientId: "baker-hughes",
               clientName: "Baker Hughes",
               location: "Jebel Ali",
               openings: 12,
               commission: 5,
               closingDate: dateOnly(25),
               startDate: dateOnly(40),
               inviteDeadline: dateOnly(5),
               slotsPerAgency: 8,
               agencyIds: ["pathfinders", "job-n-tree", "en-international"],
               recruiterIds: ["freedy-paulose", "athira-k-balan"],
               description: "6G TIG/ARC welders and mechanical pipe fitters.",
            },
            {
               id: "sample-wc-internal",
               title: "HR Coordinator",
               collarType: "WC",
               clientId: "axxon-hr-solutions-internal",
               clientName: "Axxon HR Solutions (Internal)",
               location: "Kochi",
               openings: 2,
               commission: 0,
               closingDate: dateOnly(20),
               startDate: dateOnly(30),
               inviteDeadline: dateOnly(5),
               slotsPerAgency: 3,
               agencyIds: ["al-humaid-hr"],
               recruiterIds: ["athira-k-balan", "rajesh-bhupathi"],
               description:
                  "Internal coordination for onboarding & compliance.",
            },
         ];

         for (const r of sampleReqs) {
            const { id, ...rest } = r;
            await setDoc(doc(db, "requirements", id), {
               ...rest,
               companyId: "axxon",
               status: "Open",
               createdBy: user.email,
               createdAt: serverTimestamp(),
               seededSample: true,
            });
            for (const agId of r.agencyIds) {
               const agName =
                  V2_AGENCIES.find(([s]) => s === agId)?.[1] || agId;
               await setDoc(doc(db, "requirements", id, "assignments", agId), {
                  status: "Accepted",
                  invitedAt: serverTimestamp(),
                  respondedAt: serverTimestamp(),
                  responseDeadline: r.inviteDeadline,
                  agencyName: agName,
               });
            }
            await setDoc(doc(db, "requirements", id, "private", "guidelines"), {
               doDonts:
                  "Passport copy mandatory. Check previous GCC experience.",
               updatedAt: serverTimestamp(),
            });
         }

         const sampleCands = [
            {
               id: "sc-1",
               name: "Arun Kumar",
               passportNo: "Z1002001",
               email: "arun@example.com",
               phone: "+91 9811111101",
               req: sampleReqs[0],
               sourceType: "internal",
               recruiterId: "mathew-pc",
               submitterName: "Mathew PC",
               agencyId: "axxon",
               status: "Joined",
               joinedDate: dateOnly(-2),
            },
            {
               id: "sc-2",
               name: "Babu Nair",
               passportNo: "Z1002002",
               email: "babu@example.com",
               phone: "+91 9811111102",
               req: sampleReqs[0],
               sourceType: "agency",
               agencyId: "cansun",
               submitterName: "Cansun",
               status: "Offer requested",
               offeredSalary: "12000 AED",
            },
            {
               id: "sc-3",
               name: "Charlie George",
               passportNo: "Z1002003",
               email: "charlie@example.com",
               phone: "+91 9811111103",
               req: sampleReqs[0],
               sourceType: "internal",
               recruiterId: "rajesh-bhupathi",
               submitterName: "Rajesh Bhupathi",
               agencyId: "axxon",
               status: "Serving Notice Period",
               expectedJoiningDate: dateOnly(12),
            },
            {
               id: "sc-4",
               name: "Deepak Verma",
               passportNo: "Z1002004",
               email: "deepak@example.com",
               phone: "+91 9811111104",
               req: sampleReqs[1],
               sourceType: "internal",
               recruiterId: "freedy-paulose",
               submitterName: "Freedy Paulose",
               agencyId: "axxon",
               status: "Visa Applied",
               visaRef: "EV-99881",
            },
            {
               id: "sc-5",
               name: "Ebrahim Ali",
               passportNo: "Z1002005",
               email: "ebrahim@example.com",
               phone: "+91 9811111105",
               req: sampleReqs[1],
               sourceType: "agency",
               agencyId: "pathfinders",
               submitterName: "Pathfinders",
               status: "Travel date",
               travelDate: dateOnly(4),
            },
            {
               id: "sc-6",
               name: "Faisal Khan",
               passportNo: "Z1002006",
               email: "faisal@example.com",
               phone: "+91 9811111106",
               req: sampleReqs[1],
               sourceType: "agency",
               agencyId: "job-n-tree",
               submitterName: "Job N Tree",
               status: "Pickup Allocation",
               travelDate: dateOnly(2),
               pickupDetails: "Driver Imran · Terminal 3 · 08:30 AM",
            },
            {
               id: "sc-7",
               name: "Gokul Krishnan",
               passportNo: "Z1002007",
               email: "gokul@example.com",
               phone: "+91 9811111107",
               req: sampleReqs[1],
               sourceType: "agency",
               agencyId: "en-international",
               submitterName: "EN International",
               status: "Interview scheduled",
               interviewDate: dateOnly(1) + "T11:00",
               interviewMode: "Video",
            },
            {
               id: "sc-8",
               name: "Harish Menon",
               passportNo: "Z1002008",
               email: "harish@example.com",
               phone: "+91 9811111108",
               req: sampleReqs[2],
               sourceType: "internal",
               recruiterId: "athira-k-balan",
               submitterName: "Athira K Balan",
               agencyId: "axxon",
               status: "Submission",
            },
            {
               id: "sc-9",
               name: "Irfan Shaikh",
               passportNo: "Z1002009",
               email: "irfan@example.com",
               phone: "+91 9811111109",
               req: sampleReqs[1],
               sourceType: "agency",
               agencyId: "hirelink",
               submitterName: "Hirelink",
               status: "Backout / Dropped",
               lastNote: "Accepted another local offer",
            },
         ];

         for (const c of sampleCands) {
            const { id, req, ...rest } = c;
            const nowIso = new Date().toISOString();
            await setDoc(doc(db, "candidates", id), {
               ...rest,
               requirementId: req.id,
               clientId: req.clientId,
               clientName: req.clientName,
               collarType: req.collarType,
               companyId: "axxon",
               createdBy: user.email,
               createdAt: serverTimestamp(),
               updatedAt: serverTimestamp(),
               statusUpdatedAt: serverTimestamp(),
               statusHistory: [
                  {
                     from: null,
                     to: c.status,
                     at: nowIso,
                     by: user.email,
                     note: "Sample seed",
                  },
               ],
               seededSample: true,
            });
            await setDoc(doc(db, "dedupe", `${req.id}_${c.passportNo}`), {
               requirementId: req.id,
               passportNo: c.passportNo,
               createdAt: serverTimestamp(),
            });
         }
         setMsg("Sample V2 requirements and candidates seeded!");
      } catch (e) {
         setMsg("Sample seed failed: " + e.message);
      }
      setBusy(false);
   }

   if (loading) return <FullLoader />;
   if (profile.role !== "staffing") return <p className="p-8">Admin only.</p>;

   return (
      <AppShell
         user={user}
         profile={profile}
         title="V2 Setup & Seed"
         subtitle="Initialize V2 clients, internal recruiters, agencies, or reset test data"
      >
         <Card className="space-y-4 p-6">
            <div>
               <h2 className="font-semibold">
                  1. Master Seed (Required for V2)
               </h2>
               <p className="mt-1 text-sm text-slate-600">
                  Creates Axxon, all 9 clients (Simens, Baker Hughes, Axxon HR
                  Solutions Internal, etc.), all 4 internal recruiters, and the
                  6 approved V2 agencies (and cleans up old V1 seeded agencies).
               </p>
               <button
                  className={`${btnPrimary} mt-3`}
                  disabled={busy}
                  onClick={runMasterSeed}
               >
                  Run V2 Master Seed
               </button>
            </div>

            <hr className="border-slate-100" />

            <div>
               <h2 className="font-semibold">
                  2. Optional: Clean Reset & Sample Data
               </h2>
               <p className="mt-1 text-sm text-slate-600">
                  Wipe old V1 requirements/candidates to start clean, and
                  optionally populate sample V2 data to verify Dashboard filters
                  & Excel export.
               </p>
               <div className="mt-3 flex flex-wrap gap-3">
                  <button
                     className={btnGhost}
                     disabled={busy}
                     onClick={cleanResetData}
                  >
                     Wipe Requirements & Candidates
                  </button>
                  <button
                     className={btnGhost}
                     disabled={busy}
                     onClick={seedSampleActivity}
                  >
                     Seed Sample V2 Test Data
                  </button>
                  <button
                     className={btnGhost}
                     disabled={busy}
                     onClick={removeOldNonV2Agencies}
                  >
                     Remove Old Non-V2 Test Agencies
                  </button>
               </div>
            </div>

            {msg && (
               <p className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900">
                  {msg}
               </p>
            )}
         </Card>
      </AppShell>
   );
}
