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
   writeBatch,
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
   Field,
   ic,
} from "../../components/ui";
import {
   isEmail,
   isPhone,
   isName,
   phoneKey,
   fileError,
} from "../../../lib/validate";
import { notify } from "../../../lib/notify";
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
   const [cErrors, setCErrors] = useState({});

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
      if (!accept && reason.trim().length < 10) {
         setGMsg(
            "Please give a reason of at least 10 characters for declining.",
         );
         return;
      }
      try {
         await updateDoc(
            doc(db, "requirements", id, "assignments", profile.companyId),
            {
               status: accept ? "Accepted" : "Denied",
               respondedAt: serverTimestamp(),
               denyReason: accept ? "" : reason.trim(),
            },
         );
         notify(
            req.companyId,
            accept ? "Invitation accepted" : "Invitation declined",
            `${myAssign?.agencyName || profile.companyId} ${accept ? "accepted" : "declined"} "${req.title}"${accept ? "" : ": " + reason.trim()}`,
            `/requirements/${id}`,
         );
         setDenying(false);
         setReason("");
         setGMsg("");
         loadExtra();
      } catch (e) {
         setGMsg(
            "Couldn't save your response: " +
               e.message.replace("Firebase: ", ""),
         );
      }
   }

   async function saveGuide() {
      await setDoc(doc(db, "requirements", id, "private", "guidelines"), {
         doDonts: guide,
         updatedAt: serverTimestamp(),
      });
      setGMsg("Saved ✓");
   }

   function validateCand() {
      const e = {};
      if (!isName(form.name))
         e.name = "Enter the candidate's full name (letters only).";
      if (!isEmail(form.email)) e.email = "Enter a valid email address.";
      if (!isPhone(form.phone))
         e.phone = "Enter a valid phone number (8 to 15 digits).";
      if (!resume) e.resume = "Attach the candidate's resume.";
      else {
         const fe = fileError(resume);
         if (fe) e.resume = fe;
      }
      return e;
   }

   async function addCandidate(e) {
      e.preventDefault();
      if (blocked) return;
      const ve = validateCand();
      setCErrors(ve);
      setErr("");
      if (Object.keys(ve).length) return;
      setBusy(true);
      let step = "creating the candidate";
      try {
         const cref = doc(collection(db, "candidates"));
         const batch = writeBatch(db);
         batch.set(cref, {
            name: form.name.trim(),
            email: form.email.trim().toLowerCase(),
            phone: form.phone.trim(),
            requirementId: id,
            companyId: req.companyId,
            agencyId: profile.companyId,
            status: STATUSES[0],
            createdBy: user.email,
            createdAt: serverTimestamp(),
         });
         // one record per (requirement, phone): a duplicate makes the whole batch fail
         batch.set(doc(db, "dedupe", `${id}_${phoneKey(form.phone)}`), {
            requirementId: id,
            agencyId: profile.companyId,
            createdAt: serverTimestamp(),
         });
         try {
            await batch.commit();
         } catch (e3) {
            if (e3.code === "permission-denied") throw new Error("DUPLICATE");
            throw e3;
         }
         step = "saving the status history";
         await addDoc(collection(db, "candidates", cref.id, "updates"), {
            from: null,
            to: STATUSES[0],
            note: "Candidate submitted",
            by: user.email,
            at: serverTimestamp(),
         });
         step = "uploading the resume";
         const path = `bgv/${profile.companyId}/${cref.id}/resume`;
         await uploadBytes(storageRef(storage, path), resume);
         step = "saving the resume record";
         await setDoc(doc(db, "candidates", cref.id, "documents", "resume"), {
            docType: "Resume",
            fileName: resume.name,
            path,
            by: user.email,
            at: serverTimestamp(),
         });
         if (profile.role === "agency")
            notify(
               req.companyId,
               "New candidate submitted",
               `${form.name.trim()} for "${req.title}" by ${myAssign?.agencyName || profile.companyId}`,
               `/requirements/${id}`,
            );
         setForm({ name: "", email: "", phone: "" });
         setResume(null);
         setCErrors({});
         setShow(false);
         reload();
      } catch (e2) {
         if (e2.message === "DUPLICATE") {
            setCErrors({
               phone: "A candidate with this phone number was already submitted for this requirement.",
            });
         } else {
            console.error("Failed while " + step, e2);
            setErr(
               `Failed while ${step}: ${e2.message.replace("Firebase: ", "")}`,
            );
         }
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

         {/* new submission section */}
         {show && !blocked && (
            <Card className="p-5">
               <form onSubmit={addCandidate} noValidate className="space-y-3">
                  <div className="grid gap-3 md:grid-cols-3">
                     <Field label="Full name" error={cErrors.name}>
                        <input
                           className={ic(cErrors.name)}
                           value={form.name}
                           onChange={(e) =>
                              setForm({ ...form, name: e.target.value })
                           }
                        />
                     </Field>
                     <Field label="Email" error={cErrors.email}>
                        <input
                           className={ic(cErrors.email)}
                           type="email"
                           value={form.email}
                           onChange={(e) =>
                              setForm({ ...form, email: e.target.value })
                           }
                        />
                     </Field>
                     <Field label="Phone" error={cErrors.phone}>
                        <input
                           className={ic(cErrors.phone)}
                           type="tel"
                           value={form.phone}
                           onChange={(e) =>
                              setForm({ ...form, phone: e.target.value })
                           }
                        />
                     </Field>
                  </div>
                  <Field error={cErrors.resume}>
                     <div className="flex flex-wrap items-center gap-3">
                        <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm hover:bg-slate-50">
                           {resume ? resume.name : "Attach resume (PDF / Word)"}
                           <input
                              type="file"
                              className="hidden"
                              accept=".pdf,.doc,.docx,application/pdf"
                              onChange={(e) =>
                                 setResume(e.target.files[0] || null)
                              }
                           />
                        </label>
                        <button className={btnPrimary} disabled={busy}>
                           {busy ? "Submitting..." : "Submit"}
                        </button>
                     </div>
                  </Field>
                  {err && (
                     <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
                        {err}
                     </p>
                  )}
               </form>
            </Card>
         )}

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
