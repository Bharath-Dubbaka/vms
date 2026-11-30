//app/requirements/[id]/RequirementDetailClient.js

"use client";
import { useEffect, useState, use } from "react";
// import { useParams } from "next/navigation";
import AgencyAssign from "./AgencyAssign";
import { ref as storageRef, uploadBytes } from "firebase/storage";
import Link from "next/link";
import {
   collection,
   addDoc,
   setDoc,
   updateDoc,
   doc,
   getDoc,
   serverTimestamp,
} from "firebase/firestore";
import { db, storage } from "../../../lib/firebase";
import { useUser } from "../../../lib/useUser";
import { useData, countBy } from "../../../lib/useData";
import { STATUSES } from "../../../lib/constants";
import AppShell from "../../components/AppShell";
import {
   Card,
   Badge,
   FullLoader,
   inputCls,
   btnPrimary,
} from "../../components/ui";
import CandidateCard from "./CandidateCard";

export default function RequirementDetail({ params }) {
   //    const { id } = useParams();
   const { id } = use(params);
   const { user, profile, loading } = useUser();
   const { cands, ready, reload } = useData(profile);
   const [req, setReq] = useState(null);
   const [show, setShow] = useState(false);
   const [form, setForm] = useState({ name: "", email: "", phone: "" });
   const [resume, setResume] = useState(null);
   const [err, setErr] = useState("");
   const [busy, setBusy] = useState(false);

   // useEffect(() => {
   //    if (!profile) return;
   //    getDoc(doc(db, "requirements", id)).then(
   //       (r) => r.exists() && setReq({ id: r.id, ...r.data() }),
   //    );
   // }, [profile, id]);
   function loadReq() {
      getDoc(doc(db, "requirements", id)).then(
         (r) => r.exists() && setReq({ id: r.id, ...r.data() }),
      );
   }
   useEffect(() => {
      if (profile) loadReq();
   }, [profile, id]);

   const [myAssign, setMyAssign] = useState(null);
   const [guide, setGuide] = useState("");
   const [reason, setReason] = useState("");
   const [denying, setDenying] = useState(false);
   const [gMsg, setGMsg] = useState("");

   async function loadExtra() {
      let accepted = profile.role === "staffing";
      if (profile.role === "agency") {
         const a = await getDoc(
            doc(db, "requirements", id, "assignments", profile.companyId),
         );
         const data = a.exists() ? a.data() : null;
         setMyAssign(data);
         accepted = data?.status === "Accepted";
      }
      if (accepted) {
         const g = await getDoc(
            doc(db, "requirements", id, "private", "guidelines"),
         );
         setGuide(g.exists() ? g.data().doDonts || "" : "");
      } else {
         setGuide("");
      }
   }
   useEffect(() => {
      if (profile) loadExtra();
   }, [profile, id]);

   async function respond(accept) {
      if (!accept && !reason.trim()) {
         setGMsg("Please enter a reason for declining.");
         return;
      }
      await updateDoc(
         doc(db, "requirements", id, "assignments", profile.companyId),
         {
            status: accept ? "Accepted" : "Denied",
            respondedAt: serverTimestamp(),
            denyReason: accept ? "" : reason.trim(),
         },
      );
      setDenying(false);
      setReason("");
      setGMsg("");
      loadExtra();
   }

   async function saveGuide() {
      await setDoc(doc(db, "requirements", id, "private", "guidelines"), {
         doDonts: guide,
         updatedAt: serverTimestamp(),
      });
      setGMsg("Saved ✓");
   }

   async function addCandidate(e) {
      e.preventDefault();
      if (!resume) {
         setErr("Please attach the candidate's resume before submitting.");
         return;
      }

      if (blocked) return;
      setErr("");
      setBusy(true);
      let step = "creating the candidate";
      try {
         const cref = await addDoc(collection(db, "candidates"), {
            ...form,
            requirementId: id,
            companyId: req.companyId,
            agencyId: profile.companyId,
            status: STATUSES[0],
            createdBy: user.email,
            createdAt: serverTimestamp(),
         });
         step = "saving the status history";
         await addDoc(collection(db, "candidates", cref.id, "updates"), {
            from: null,
            to: STATUSES[0],
            note: "Candidate submitted",
            by: user.email,
            at: serverTimestamp(),
         });
         if (resume) {
            step = "uploading the resume";
            const path = `bgv/${profile.companyId}/${cref.id}/resume`;
            await uploadBytes(storageRef(storage, path), resume);
            step = "saving the resume record";
            await setDoc(
               doc(db, "candidates", cref.id, "documents", "resume"),
               {
                  docType: "Resume",
                  fileName: resume.name,
                  path,
                  by: user.email,
                  at: serverTimestamp(),
               },
            );
         }
         setForm({ name: "", email: "", phone: "" });
         setResume(null);
         setShow(false);
         reload();
      } catch (e2) {
         console.error("Failed while " + step, e2);
         setErr(
            `Failed while ${step}: ${e2.message.replace("Firebase: ", "")}`,
         );
      }
      setBusy(false);
   }

   if (loading || !ready || !req) return <FullLoader />;
   const rc = cands.filter((c) => c.requirementId === id);
   const isAgency = profile.role === "agency";
   const slots = req.slotsPerAgency || 3;
   const used = rc.filter(
      (c) => c.agencyId === profile.companyId && c.status !== "Rejected",
   ).length;
   const closed =
      !!req.closingDate && new Date(req.closingDate + "T23:59:59") < new Date();
   const notAccepted = isAgency && myAssign?.status !== "Accepted";
   const blocked = isAgency && (notAccepted || used >= slots || closed);

   const stats = [
      ["Openings", req.openings],
      ["Submitted", rc.length],
      ["Shortlisted", countBy(rc, "Shortlisted")],
      ["Interview", countBy(rc, "Interview")],
      ["Offered", countBy(rc, "Offered")],
      ["Joined", countBy(rc, "Joined")],
   ];

   return (
      <AppShell
         user={user}
         title={req.title}
         subtitle={`${req.category} · ${req.location || "No location"}`}
         actions={
            <>
               <Link
                  href="/requirements"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm hover:bg-slate-50"
               >
                  ← Back
               </Link>
               <button
                  className={btnPrimary}
                  disabled={blocked}
                  onClick={() => setShow(!show)}
               >
                  {show
                     ? "Cancel"
                     : notAccepted
                       ? "Accept invitation first"
                       : closed
                         ? "Closed"
                         : blocked
                           ? "Slots full"
                           : "+ Submit candidate"}
               </button>
            </>
         }
      >
         <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
            {stats.map(([l, v]) => (
               <Card key={l} className="p-4 text-center">
                  <p className="text-2xl font-semibold">{v}</p>
                  <p className="text-xs text-slate-500">{l}</p>
               </Card>
            ))}
         </div>

         {/* Details card */}
         <Card className="space-y-4 p-5">
            <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-5">
               <div>
                  <p className="text-xs text-slate-500">Commission</p>
                  <p className="font-medium">
                     {req.commission ? `${req.commission}%` : "-"}
                  </p>
               </div>
               <div>
                  <p className="text-xs text-slate-500">Submission deadline</p>
                  <p className="font-medium">{req.closingDate || "-"}</p>
               </div>
               <div>
                  <p className="text-xs text-slate-500">Expected start</p>
                  <p className="font-medium">{req.startDate || "-"}</p>
               </div>
               <div>
                  <p className="text-xs text-slate-500">Positions</p>
                  <p className="font-medium">{req.openings}</p>
               </div>
               <div>
                  <p className="text-xs text-slate-500">
                     {isAgency ? "Your slots" : "Slots per agency"}
                  </p>
                  <p className="font-medium">
                     {isAgency ? `${used}/${slots} used` : slots}
                  </p>
               </div>
            </div>
            <div>
               <p className="mb-1 text-xs text-slate-500">Job description</p>
               <p className="whitespace-pre-wrap text-sm">
                  {req.description || "No description provided."}
               </p>
            </div>
         </Card>

         {isAgency && myAssign?.status === "Invited" && (
            <Card className="space-y-3 border-amber-300 bg-amber-50 p-5">
               <h2 className="font-semibold">
                  You have been invited to this requirement
               </h2>
               <p className="text-sm text-slate-700">
                  Respond by{" "}
                  <b>{myAssign.responseDeadline || "no deadline set"}</b>.
                  Accept to unlock the full guidelines and submit candidates.
               </p>
               {!denying ? (
                  <div className="flex gap-2">
                     <button
                        className={btnPrimary}
                        onClick={() => respond(true)}
                     >
                        Accept
                     </button>
                     <button
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm"
                        onClick={() => setDenying(true)}
                     >
                        Deny
                     </button>
                  </div>
               ) : (
                  <div className="space-y-2">
                     <textarea
                        className={inputCls}
                        rows={3}
                        placeholder="Reason for declining (required)"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                     />
                     <div className="flex gap-2">
                        <button
                           className={btnPrimary}
                           onClick={() => respond(false)}
                        >
                           Confirm decline
                        </button>
                        <button
                           className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm"
                           onClick={() => setDenying(false)}
                        >
                           Back
                        </button>
                     </div>
                  </div>
               )}
               {gMsg && <p className="text-sm text-rose-700">{gMsg}</p>}
            </Card>
         )}
         {isAgency && myAssign?.status === "Denied" && (
            <Card className="bg-rose-50 p-5 text-sm">
               You declined this requirement. Reason: {myAssign.denyReason}.
               Axxon can re-invite you.
            </Card>
         )}
         {isAgency && !myAssign && (
            <Card className="bg-amber-50 p-5 text-sm">
               No invitation on record for your agency. Please contact Axxon.
            </Card>
         )}

         <Card className="space-y-2 p-5">
            <h2 className="font-semibold">
               {"Do's and don'ts for submission"}
            </h2>
            {profile.role === "staffing" ? (
               <>
                  <textarea
                     className={inputCls}
                     rows={4}
                     value={guide}
                     onChange={(e) => setGuide(e.target.value)}
                  />
                  <div className="flex items-center gap-3">
                     <button className={btnPrimary} onClick={saveGuide}>
                        Save
                     </button>
                     {gMsg && (
                        <span className="text-sm text-slate-600">{gMsg}</span>
                     )}
                  </div>
               </>
            ) : myAssign?.status === "Accepted" ? (
               <p className="whitespace-pre-wrap text-sm">
                  {guide || "No specific guidelines provided."}
               </p>
            ) : (
               <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                  🔒 Unlocked once you accept this requirement.
               </p>
            )}
         </Card>

         {profile.role === "staffing" && (
            <AgencyAssign req={req} cands={rc} onChange={loadReq} />
         )}
         {show && !blocked && (
            <Card className="p-5">
               <form onSubmit={addCandidate} className="space-y-3">
                  <div className="grid gap-3 md:grid-cols-3">
                     <input
                        className={inputCls}
                        placeholder="Full name"
                        required
                        value={form.name}
                        onChange={(e) =>
                           setForm({ ...form, name: e.target.value })
                        }
                     />
                     <input
                        className={inputCls}
                        placeholder="Email"
                        value={form.email}
                        onChange={(e) =>
                           setForm({ ...form, email: e.target.value })
                        }
                     />
                     <input
                        className={inputCls}
                        placeholder="Phone"
                        value={form.phone}
                        onChange={(e) =>
                           setForm({ ...form, phone: e.target.value })
                        }
                     />
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                     <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm hover:bg-slate-50">
                        {resume ? resume.name : "Attach resume (PDF / Word)"}
                        <input
                           type="file"
                           className="hidden"
                           accept=".pdf,.doc,.docx"
                           onChange={(e) => {
                              setResume(e.target.files[0] || null);
                              setErr("");
                           }}
                        />
                     </label>

                     <button className={btnPrimary} disabled={busy}>
                        {busy ? "Submitting..." : "Submit"}
                     </button>
                  </div>

                  {err && (
                     <p className="text-sm text-rose-600 flex items-center gap-1">
                        ⚠ {err}
                     </p>
                  )}
               </form>
            </Card>
         )}

         <div className="space-y-3">
            <h2 className="font-semibold">
               Candidates <span className="text-slate-400">({rc.length})</span>
            </h2>
            {rc.map((c) => (
               <CandidateCard
                  key={c.id}
                  cand={c}
                  user={user}
                  profile={profile}
                  onChange={reload}
               />
            ))}
            {rc.length === 0 && (
               <Card className="p-8 text-center text-sm text-slate-500">
                  No candidates yet. Submit the first one.
               </Card>
            )}
         </div>
      </AppShell>
   );
}
