"use client";
import { useState } from "react";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../../lib/firebase";
import { useUser } from "../../../lib/useUser";
import AppShell from "../../components/AppShell";
import { Card, FullLoader, btnPrimary } from "../../components/ui";

const AGENCIES = [
   ["ajeets", "Ajeets"],
   ["cansun", "Cansun Manpower Experts"],
   ["en-international", "EN International"],
   ["global-edge", "Global Edge"],
   ["hirelink-hr", "Hirelink HR"],
   ["inhouse-recruiter", "Inhouse Recruiter"],
   ["job-n-tree", "Job N Tree"],
   ["mentor-ed", "Mentor Ed Solutions LLP"],
   ["radgeway", "Radgeway Services FZC LLC"],
   ["seagull-hr", "Seagull International HR"],
   ["trisect-global", "Trisect Global"],
];
const SPOCS = [
   "Arjun Rao",
   "Meera Nair",
   "Imran Khan",
   "Sneha Iyer",
   "Vikram Shah",
   "Neha Gupta",
   "Rahul Verma",
   "Pooja Menon",
   "Sanjay Kulkarni",
   "Fatima Ali",
   "Rohit Das",
];

function dummy(i, slug) {
   const m = String((i % 9) + 1).padStart(2, "0");
   return {
      licenseNo: `LIC-2026-${String(i + 1).padStart(3, "0")}`,
      licenseExpiry: `2027-${m}-28`,
      agreementDate: `2026-${m}-15`,
      agreementExpiry: `2027-${m}-14`,
      spocs: [
         {
            name: SPOCS[i],
            designation: "Account Manager",
            email: `spoc1.${slug}@example.com`,
            phone: `+91 90000 0${String(i + 1).padStart(4, "0")}`,
         },
         {
            name: "Ravi Menon",
            designation: "Recruitment Head",
            email: `spoc2.${slug}@example.com`,
            phone: `+91 91000 0${String(i + 1).padStart(4, "0")}`,
         },
         {
            name: "Anita Joshi",
            designation: "Director",
            email: `spoc3.${slug}@example.com`,
            phone: `+91 92000 0${String(i + 1).padStart(4, "0")}`,
         },
      ],
   };
}

export default function Seed() {
   const { user, profile, loading } = useUser();
   const [msg, setMsg] = useState("");
   const [busy, setBusy] = useState(false);

   async function run() {
      setBusy(true);
      setMsg("Seeding...");
      try {
         await setDoc(
            doc(db, "companies", "axxon"),
            { name: "Axxon", type: "staffing", createdAt: serverTimestamp() },
            { merge: true },
         );
         for (let i = 0; i < AGENCIES.length; i++) {
            const [slug, name] = AGENCIES[i];
            await setDoc(
               doc(db, "companies", slug),
               {
                  name,
                  type: "agency",
                  status: "approved",
                  seeded: true,
                  ...dummy(i, slug),
                  createdAt: serverTimestamp(),
               },
               { merge: true },
            );
         }
         setMsg(
            `Done. Created Axxon and ${AGENCIES.length} approved agencies.`,
         );
      } catch (e) {
         setMsg("Failed: " + e.message);
      }
      setBusy(false);
   }

   if (loading) return <FullLoader />;
   if (profile.role !== "staffing") return <p className="p-8">Admin only.</p>;

   return (
      <AppShell
         user={user}
         title="Seed data"
         subtitle="One-time setup for Axxon and the approved agencies"
      >
         <Card className="space-y-3 p-6">
            <p className="text-sm text-slate-600">
               Creates the Axxon organisation and {AGENCIES.length} approved
               agencies with dummy SPOC, license and agreement details. DVG is
               added through onboarding instead.
            </p>
            <button className={btnPrimary} disabled={busy} onClick={run}>
               Run seed
            </button>
            {msg && <p className="text-sm">{msg}</p>}
         </Card>
      </AppShell>
   );
}
