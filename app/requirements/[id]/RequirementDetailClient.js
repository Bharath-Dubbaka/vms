"use client";
import { useEffect, useState, use } from "react";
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
import { STATUSES, STATUS_GROUPS } from "../../../lib/constants";
import { exportCandidatesExcel } from "../../../lib/exportExcel";
import AppShell from "../../components/AppShell";
import {
   Card,
   Badge,
   FullLoader,
   inputCls,
   btnPrimary,
   btnGhost,
   Field,
   ic,
} from "../../components/ui";
import {
   isEmail,
   isPhone,
   isName,
   isPassport,
   passportKey,
   fileError,
} from "../../../lib/validate";
import { notify } from "../../../lib/notify";
import CandidateCard from "./CandidateCard";

export default function RequirementDetail({ params }) {
   const { id } = use(params);
   const { user, profile, loading } = useUser();
   const { cands, recruiters, agencies, ready, reload } = useData(profile);
   const [req, setReq] = useState(null);
   const [show, setShow] = useState(false);

   const [form, setForm] = useState({
      name: "",
      passportNo: "",
      email: "",
      phone: "",
      sourceType: "internal",
      recruiterId: "",
      agencyId: "",
      initialStatus: STATUSES[0],
   });
   const [resume, setResume] = useState(null);
   const [err, setErr] = useState("");
   const [busy, setBusy] = useState(false);
   const [cErrors, setCErrors] = useState({});

   function loadReq() {
      getDoc(doc(db, "requirements", id)).then(
         (r) => r.exists() && setReq({ id: r.id, ...r.data() }),
      );
   }
   useEffect(() => {
      if (profile) loadReq();
   }, [profile, id]);

   // Set sensible defaults for Rajesh's submitter dropdowns
   useEffect(() => {
      if (!req || profile?.role !== "staffing") return;
      setForm((prev) => ({
         ...prev,
         recruiterId:
            prev.recruiterId ||
            req.recruiterIds?.[0] ||
            recruiters[0]?.id ||
            "rajesh-bhupathi",
         agencyId: prev.agencyId || req.agencyIds?.[0] || agencies[0]?.id || "",
      }));
   }, [req, profile, recruiters, agencies]);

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

   if (loading || !ready || !req) return <FullLoader />;

   const rc = cands.filter((c) => c.requirementId === id);
   const isAgency = profile.role === "agency";
   const isStaff = profile.role === "staffing";
   const slots = req.slotsPerAgency || 3;

   const agencyUsedCount = (agId) =>
      rc.filter(
         (c) =>
            c.agencyId === agId &&
            c.sourceType !== "internal" &&
            ![
               "Interview Rejected",
               "Offer Declined",
               "Backout / Dropped",
            ].includes(c.status),
      ).length;

   const used = agencyUsedCount(profile.companyId);
   const closed =
      !!req.closingDate && new Date(req.closingDate + "T23:59:59") < new Date();
   const notAccepted = isAgency && myAssign?.status !== "Accepted";
   const blocked = isAgency && (notAccepted || used >= slots || closed);

   function validateCand() {
      const e = {};
      if (!isName(form.name))
         e.name = "Enter the candidate's full name (letters only).";
      if (!isPassport(form.passportNo))
         e.passportNo =
            "Enter a valid Passport Number (6–15 alphanumeric characters).";
      if (!isEmail(form.email)) e.email = "Enter a valid email address.";
      if (!isPhone(form.phone))
         e.phone = "Enter a valid phone number (8 to 15 digits).";
      if (!resume) e.resume = "Attach the candidate's resume.";
      else {
         const fe = fileError(resume);
         if (fe) e.resume = fe;
      }

      if (isStaff) {
         if (form.sourceType === "internal" && !form.recruiterId) {
            e.submitter = "Select an internal recruiter.";
         }
         if (form.sourceType === "agency") {
            if (!form.agencyId) {
               e.submitter = "Select an agency.";
            } else if (agencyUsedCount(form.agencyId) >= slots) {
               e.submitter = `This agency has reached all ${slots} slots for this requirement.`;
            }
         }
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
         const pKey = passportKey(form.passportNo);
         const isInternalSubmit = isStaff && form.sourceType === "internal";
         const targetAgencyId = isAgency
            ? profile.companyId
            : isInternalSubmit
              ? profile.companyId
              : form.agencyId;

         const submitterName = isAgency
            ? myAssign?.agencyName || profile.companyId
            : isInternalSubmit
              ? recruiters.find((r) => r.id === form.recruiterId)?.name ||
                form.recruiterId
              : agencies.find((a) => a.id === form.agencyId)?.name ||
                form.agencyId;

         const initialStatus = isStaff ? form.initialStatus : STATUSES[0];
         const nowIso = new Date().toISOString();

         const cref = doc(collection(db, "candidates"));
         const batch = writeBatch(db);
         batch.set(cref, {
            name: form.name.trim(),
            passportNo: pKey,
            email: form.email.trim().toLowerCase(),
            phone: form.phone.trim(),
            requirementId: id,
            clientId: req.clientId || "",
            clientName: req.clientName || "",
            collarType: req.collarType || req.category || "",
            companyId: req.companyId,
            agencyId: targetAgencyId,
            sourceType: isInternalSubmit ? "internal" : "agency",
            recruiterId: isInternalSubmit ? form.recruiterId : "",
            submitterName,
            status: initialStatus,
            statusHistory: [
               {
                  from: null,
                  to: initialStatus,
                  at: nowIso,
                  by: user.email,
                  note: "Candidate submitted",
               },
            ],
            createdBy: user.email,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            statusUpdatedAt: serverTimestamp(),
         });

         // One record per (requirement, passportNo): duplicate makes whole batch fail
         batch.set(doc(db, "dedupe", `${id}_${pKey}`), {
            requirementId: id,
            passportNo: pKey,
            agencyId: targetAgencyId,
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
            to: initialStatus,
            note: `Submitted (${submitterName})`,
            by: user.email,
            at: serverTimestamp(),
         });

         step = "uploading the resume";
         const path = `bgv/${targetAgencyId}/${cref.id}/resume`;
         await uploadBytes(storageRef(storage, path), resume);

         step = "saving the resume record";
         await setDoc(doc(db, "candidates", cref.id, "documents", "resume"), {
            docType: "Resume",
            fileName: resume.name,
            path,
            by: user.email,
            at: serverTimestamp(),
         });

         if (isAgency) {
            notify(
               req.companyId,
               "New candidate submitted",
               `${form.name.trim()} (${pKey}) for "${req.title}" by ${submitterName}`,
               `/requirements/${id}`,
            );
         } else if (!isInternalSubmit && targetAgencyId !== req.companyId) {
            notify(
               targetAgencyId,
               "Candidate logged for your agency",
               `${form.name.trim()} (${pKey}) added to "${req.title}" by Axxon.`,
               `/requirements/${id}`,
            );
         }

         setForm((prev) => ({
            ...prev,
            name: "",
            passportNo: "",
            email: "",
            phone: "",
            initialStatus: STATUSES[0],
         }));
         setResume(null);
         setCErrors({});
         setShow(false);
         reload();
      } catch (e2) {
         if (e2.message === "DUPLICATE") {
            setCErrors({
               passportNo:
                  "A candidate with this Passport Number was already submitted for this requirement.",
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

   const collar = req.collarType || req.category || "-";
   const stats = [
      ["Openings", req.openings],
      ["Submitted", rc.length],
      [
         "Interviews",
         rc.filter((c) => STATUS_GROUPS.interviews.includes(c.status)).length,
      ],
      [
         "Paperworks",
         rc.filter((c) => STATUS_GROUPS.paperworks.includes(c.status)).length,
      ],
      [
         "Onboarding",
         rc.filter(
            (c) =>
               STATUS_GROUPS.offerNotice.includes(c.status) ||
               STATUS_GROUPS.mobilization.includes(c.status),
         ).length,
      ],
      ["Joined", countBy(rc, "Joined")],
   ];

   return (
      <AppShell
         user={user}
         profile={profile}
         title={req.title}
         subtitle={`${req.clientName || "Axxon"} · ${collar} · ${req.location || "No location"}`}
         actions={
            <div className="flex flex-wrap gap-2">
               <Link href="/requirements" className={btnGhost}>
                  ← Back
               </Link>
               <button
                  className={btnGhost}
                  onClick={() =>
                     exportCandidatesExcel(
                        rc,
                        [req],
                        agencies,
                        recruiters,
                        `Req_${req.title.replace(/\s+/g, "_")}`,
                     )
                  }
               >
                  ⬇ Export Excel
               </button>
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
            </div>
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

         <Card className="space-y-4 p-5">
            <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-6">
               <div>
                  <p className="text-xs text-slate-500">Client</p>
                  <p className="font-medium">{req.clientName || "-"}</p>
               </div>
               <div>
                  <p className="text-xs text-slate-500">Collar Type</p>
                  <Badge>{collar}</Badge>
               </div>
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

         {show && !blocked && (
            <Card className="p-5">
               <form onSubmit={addCandidate} noValidate className="space-y-4">
                  {isStaff && (
                     <div className="grid gap-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 md:grid-cols-3">
                        <Field label="Submitted By">
                           <select
                              className={inputCls}
                              value={form.sourceType}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    sourceType: e.target.value,
                                 })
                              }
                           >
                              <option value="internal">
                                 Internal Recruiter
                              </option>
                              <option value="agency">Agency</option>
                           </select>
                        </Field>

                        {form.sourceType === "internal" ? (
                           <Field
                              label="Select Internal Recruiter"
                              error={cErrors.submitter}
                           >
                              <select
                                 className={ic(cErrors.submitter)}
                                 value={form.recruiterId}
                                 onChange={(e) =>
                                    setForm({
                                       ...form,
                                       recruiterId: e.target.value,
                                    })
                                 }
                              >
                                 <option value="">
                                    -- Choose recruiter --
                                 </option>
                                 {recruiters.map((r) => (
                                    <option key={r.id} value={r.id}>
                                       {r.name}
                                       {(req.recruiterIds || []).includes(r.id)
                                          ? " (Assigned)"
                                          : ""}
                                    </option>
                                 ))}
                              </select>
                           </Field>
                        ) : (
                           <Field
                              label="Select Agency (counts toward agency slots)"
                              error={cErrors.submitter}
                           >
                              <select
                                 className={ic(cErrors.submitter)}
                                 value={form.agencyId}
                                 onChange={(e) =>
                                    setForm({
                                       ...form,
                                       agencyId: e.target.value,
                                    })
                                 }
                              >
                                 <option value="">-- Choose agency --</option>
                                 {agencies.map((a) => {
                                    const u = agencyUsedCount(a.id);
                                    return (
                                       <option key={a.id} value={a.id}>
                                          {a.name} ({u}/{slots} slots)
                                          {(req.agencyIds || []).includes(a.id)
                                             ? " · Assigned"
                                             : ""}
                                       </option>
                                    );
                                 })}
                              </select>
                           </Field>
                        )}

                        <Field label="Initial Status">
                           <select
                              className={inputCls}
                              value={form.initialStatus}
                              onChange={(e) =>
                                 setForm({
                                    ...form,
                                    initialStatus: e.target.value,
                                 })
                              }
                           >
                              {STATUSES.map((s) => (
                                 <option key={s} value={s}>
                                    {s}
                                 </option>
                              ))}
                           </select>
                        </Field>
                     </div>
                  )}

                  <div className="grid gap-3 md:grid-cols-4">
                     <Field label="Full name *" error={cErrors.name}>
                        <input
                           className={ic(cErrors.name)}
                           value={form.name}
                           onChange={(e) =>
                              setForm({ ...form, name: e.target.value })
                           }
                        />
                     </Field>
                     <Field
                        label="Passport Number *"
                        error={cErrors.passportNo}
                     >
                        <input
                           className={ic(cErrors.passportNo)}
                           placeholder="e.g. Z1234567"
                           value={form.passportNo}
                           onChange={(e) =>
                              setForm({ ...form, passportNo: e.target.value })
                           }
                        />
                     </Field>
                     <Field label="Email *" error={cErrors.email}>
                        <input
                           className={ic(cErrors.email)}
                           type="email"
                           value={form.email}
                           onChange={(e) =>
                              setForm({ ...form, email: e.target.value })
                           }
                        />
                     </Field>
                     <Field label="Phone *" error={cErrors.phone}>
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
                           {resume
                              ? resume.name
                              : "Attach resume (PDF / Word) *"}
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
                           {busy ? "Submitting..." : "Submit candidate"}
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
            {isStaff ? (
               <>
                  <textarea
                     className={inputCls}
                     rows={3}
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

         {isStaff && (
            <AgencyAssign
               req={req}
               recruiters={recruiters}
               cands={rc}
               onChange={() => {
                  loadReq();
                  reload();
               }}
            />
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
