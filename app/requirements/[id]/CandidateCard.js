"use client";
import { useState, useEffect } from "react";
import {
   collection,
   addDoc,
   doc,
   updateDoc,
   getDocs,
   serverTimestamp,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "../../../lib/firebase";
import {
   DOC_TYPES,
   NEXT_STATUS,
   BGV_UNLOCKED_STATUSES,
   REASON_REQUIRED_STATUSES,
   STAGE_FIELDS,
} from "../../../lib/constants";
import { fileError, todayStr } from "../../../lib/validate";
import { notify } from "../../../lib/notify";
import {
   Card,
   Badge,
   inputCls,
   btnPrimary,
   btnGhost,
   initials,
   Field,
} from "../../components/ui";

const UPLOAD_TYPES = DOC_TYPES.filter((t) => t !== "Resume");

export default function CandidateCard({ cand, user, profile, onChange }) {
   const [open, setOpen] = useState(false);
   const [history, setHistory] = useState([]);
   const [docs, setDocs] = useState([]);

   // Status & stage-metadata transition form
   const [targetStatus, setTargetStatus] = useState(cand.status);
   const [editingStage, setEditingStage] = useState(false);
   const [stageForm, setStageForm] = useState({
      note: "",
      interviewDate: cand.interviewDate || "",
      interviewMode: cand.interviewMode || "Video",
      expectedSalary: cand.expectedSalary || "",
      offeredSalary: cand.offeredSalary || "",
      expectedJoiningDate: cand.expectedJoiningDate || "",
      visaRef: cand.visaRef || "",
      ticketStatus: cand.ticketStatus || "",
      travelDate: cand.travelDate || "",
      pickupDetails: cand.pickupDetails || "",
      joinedDate: cand.joinedDate || todayStr(),
   });

   const [docType, setDocType] = useState(UPLOAD_TYPES[0]);
   const [msg, setMsg] = useState("");
   const [sErr, setSErr] = useState("");
   const [savingStatus, setSavingStatus] = useState(false);

   const isStaff = profile.role === "staffing";
   const canUpload = isStaff || BGV_UNLOCKED_STATUSES.includes(cand.status);
   const next = NEXT_STATUS[cand.status] || [];
   const link = `/requirements/${cand.requirementId}`;
   const isInternal = cand.sourceType === "internal" || !!cand.recruiterId;

   useEffect(() => {
      setTargetStatus(cand.status);
   }, [cand.status]);

   async function loadDetails() {
      const h = await getDocs(collection(db, "candidates", cand.id, "updates"));
      setHistory(
         h.docs
            .map((d) => d.data())
            .sort((a, b) => (a.at?.seconds || 0) - (b.at?.seconds || 0)),
      );
      const d = await getDocs(
         collection(db, "candidates", cand.id, "documents"),
      );
      setDocs(d.docs.map((x) => x.data()));
   }

   function toggle() {
      if (!open) loadDetails();
      setOpen(!open);
   }

   function onSelectStatus(val) {
      setTargetStatus(val);
      setSErr("");
      setEditingStage(val !== cand.status);
   }

   async function applyStatusUpdate(e) {
      e.preventDefault();
      setSErr("");
      const to = targetStatus;
      if (to !== cand.status && !next.includes(to)) {
         setSErr(
            `Cannot move from ${cand.status} to ${to}. Allowed: ${next.join(", ") || "none"}.`,
         );
         return;
      }

      if (
         REASON_REQUIRED_STATUSES.includes(to) &&
         stageForm.note.trim().length < 5
      ) {
         setSErr(
            "Add a reason (at least 5 characters) in the note box for this status.",
         );
         return;
      }

      const cfg = STAGE_FIELDS[to];
      if (
         cfg?.required?.includes("interviewDate") &&
         !stageForm.interviewDate
      ) {
         setSErr("Enter the interview date & time.");
         return;
      }
      if (
         cfg?.required?.includes("expectedJoiningDate") &&
         !stageForm.expectedJoiningDate
      ) {
         setSErr("Enter the expected joining date.");
         return;
      }
      if (cfg?.required?.includes("travelDate") && !stageForm.travelDate) {
         setSErr("Enter the travel date.");
         return;
      }
      if (
         cfg?.required?.includes("pickupDetails") &&
         stageForm.pickupDetails.trim().length < 3
      ) {
         setSErr("Enter pickup allocation details.");
         return;
      }

      setSavingStatus(true);
      try {
         const nowIso = new Date().toISOString();
         const prevHist = Array.isArray(cand.statusHistory)
            ? cand.statusHistory
            : [];
         const newEntry = {
            from: cand.status,
            to,
            at: nowIso,
            by: user.email,
            note: stageForm.note.trim(),
         };

         const patch = {
            status: to,
            updatedAt: serverTimestamp(),
            statusUpdatedAt: serverTimestamp(),
            lastNote: stageForm.note.trim() || cand.lastNote || "",
            statusHistory:
               to !== cand.status ? [...prevHist, newEntry] : prevHist,
         };

         if (stageForm.interviewDate)
            patch.interviewDate = stageForm.interviewDate;
         if (stageForm.interviewMode)
            patch.interviewMode = stageForm.interviewMode;
         if (stageForm.expectedSalary)
            patch.expectedSalary = stageForm.expectedSalary.trim();
         if (stageForm.offeredSalary)
            patch.offeredSalary = stageForm.offeredSalary.trim();
         if (stageForm.expectedJoiningDate)
            patch.expectedJoiningDate = stageForm.expectedJoiningDate;
         if (stageForm.visaRef) patch.visaRef = stageForm.visaRef.trim();
         if (stageForm.ticketStatus)
            patch.ticketStatus = stageForm.ticketStatus.trim();
         if (stageForm.travelDate) patch.travelDate = stageForm.travelDate;
         if (stageForm.pickupDetails)
            patch.pickupDetails = stageForm.pickupDetails.trim();
         if (to === "Joined")
            patch.joinedDate = stageForm.joinedDate || todayStr();

         await updateDoc(doc(db, "candidates", cand.id), patch);

         if (to !== cand.status || stageForm.note.trim()) {
            await addDoc(collection(db, "candidates", cand.id, "updates"), {
               from: cand.status,
               to,
               note: stageForm.note.trim() || "Stage details updated",
               by: user.email,
               at: serverTimestamp(),
            });
         }

         if (
            !isInternal &&
            cand.agencyId &&
            cand.agencyId !== cand.companyId &&
            to !== cand.status
         ) {
            notify(
               cand.agencyId,
               `${cand.name}: ${cand.status} → ${to}`,
               stageForm.note.trim(),
               link,
            );
         }

         setStageForm((prev) => ({ ...prev, note: "" }));
         setEditingStage(false);
         onChange();
         if (open) loadDetails();
      } catch (err) {
         setSErr(
            "Couldn't update status: " + err.message.replace("Firebase: ", ""),
         );
      }
      setSavingStatus(false);
   }

   async function upload(e) {
      const file = e.target.files[0];
      e.target.value = "";
      const fe = fileError(file);
      if (fe) {
         setMsg(fe);
         return;
      }
      setMsg("Uploading...");
      try {
         const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
         const path = `bgv/${cand.agencyId}/${cand.id}/docs/${Date.now()}_${safeName}`;
         await uploadBytes(ref(storage, path), file);
         await addDoc(collection(db, "candidates", cand.id, "documents"), {
            docType,
            fileName: file.name,
            path,
            by: user.email,
            at: serverTimestamp(),
         });
         if (profile.role === "agency")
            notify(
               cand.companyId,
               `New document: ${docType}`,
               `${cand.name} · ${file.name}`,
               link,
            );
         setMsg("Uploaded ✓");
         loadDetails();
      } catch (err) {
         console.error(err);
         setMsg(
            canUpload
               ? "Upload failed. Check the file type and size, then try again."
               : "BGV documents unlock once candidate moves to Interview requested or later.",
         );
      }
   }

   async function view(path) {
      window.open(await getDownloadURL(ref(storage, path)), "_blank");
   }

   const activeStageFields = STAGE_FIELDS[targetStatus]?.fields || [];

   return (
      <Card className="overflow-hidden">
         <div className="flex flex-wrap items-center gap-4 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
               {initials(cand.name)}
            </span>
            <div className="min-w-0 flex-1">
               <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{cand.name}</p>
                  {cand.passportNo && (
                     <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-mono text-slate-700">
                        PP: {cand.passportNo}
                     </span>
                  )}
                  <Badge>{isInternal ? "Internal" : "Agency"}</Badge>
               </div>
               <p className="truncate text-sm text-slate-500">
                  {[cand.email, cand.phone].filter(Boolean).join(" · ") ||
                     "No contact details"}
               </p>
               <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500">
                  <span>
                     By: <b>{cand.submitterName || cand.agencyId || "Axxon"}</b>
                  </span>
                  {cand.interviewDate && (
                     <span>
                        Interview: {cand.interviewDate.replace("T", " ")}
                     </span>
                  )}
                  {cand.expectedJoiningDate && (
                     <span>EJD: {cand.expectedJoiningDate}</span>
                  )}
                  {cand.travelDate && <span>Travel: {cand.travelDate}</span>}
                  {cand.pickupDetails && (
                     <span>Pickup: {cand.pickupDetails}</span>
                  )}
               </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
               {isStaff && next.length > 0 ? (
                  <select
                     value={targetStatus}
                     onChange={(e) => onSelectStatus(e.target.value)}
                     className={inputCls}
                  >
                     <option value={cand.status}>{cand.status}</option>
                     {next.map((s) => (
                        <option key={s} value={s}>
                           Move → {s}
                        </option>
                     ))}
                  </select>
               ) : (
                  <Badge>{cand.status}</Badge>
               )}

               {isStaff && (
                  <button
                     type="button"
                     onClick={() => setEditingStage(!editingStage)}
                     className="text-xs text-slate-600 hover:underline"
                  >
                     {editingStage ? "Close" : "Update stage/dates"}
                  </button>
               )}

               <button
                  type="button"
                  onClick={toggle}
                  className="text-sm text-indigo-600 hover:underline"
               >
                  {open ? "Hide" : "Details"}
               </button>
            </div>
         </div>

         {/* Stage Update & Metadata Drawer */}
         {isStaff && editingStage && (
            <form
               onSubmit={applyStatusUpdate}
               className="space-y-3 border-t border-indigo-100 bg-indigo-50/40 px-5 py-4"
            >
               <div className="grid gap-3 md:grid-cols-3">
                  <Field label="Target Status">
                     <select
                        className={inputCls}
                        value={targetStatus}
                        onChange={(e) => setTargetStatus(e.target.value)}
                     >
                        <option value={cand.status}>
                           {cand.status} (Keep)
                        </option>
                        {next.map((s) => (
                           <option key={s} value={s}>
                              {s}
                           </option>
                        ))}
                     </select>
                  </Field>

                  {activeStageFields.includes("interviewDate") && (
                     <Field label="Interview Date & Time *">
                        <input
                           type="datetime-local"
                           className={inputCls}
                           value={stageForm.interviewDate}
                           onChange={(e) =>
                              setStageForm({
                                 ...stageForm,
                                 interviewDate: e.target.value,
                              })
                           }
                        />
                     </Field>
                  )}

                  {activeStageFields.includes("interviewMode") && (
                     <Field label="Interview Mode">
                        <select
                           className={inputCls}
                           value={stageForm.interviewMode}
                           onChange={(e) =>
                              setStageForm({
                                 ...stageForm,
                                 interviewMode: e.target.value,
                              })
                           }
                        >
                           <option>Video</option>
                           <option>In-Person</option>
                           <option>Phone</option>
                        </select>
                     </Field>
                  )}

                  {activeStageFields.includes("expectedSalary") && (
                     <Field label="Salary Expectation / Confirmation">
                        <input
                           className={inputCls}
                           placeholder="e.g. 8500 AED"
                           value={stageForm.expectedSalary}
                           onChange={(e) =>
                              setStageForm({
                                 ...stageForm,
                                 expectedSalary: e.target.value,
                              })
                           }
                        />
                     </Field>
                  )}

                  {activeStageFields.includes("offeredSalary") && (
                     <Field label="Offered Salary / Package">
                        <input
                           className={inputCls}
                           placeholder="e.g. 9000 AED"
                           value={stageForm.offeredSalary}
                           onChange={(e) =>
                              setStageForm({
                                 ...stageForm,
                                 offeredSalary: e.target.value,
                              })
                           }
                        />
                     </Field>
                  )}

                  {activeStageFields.includes("expectedJoiningDate") && (
                     <Field label="Expected Joining Date *">
                        <input
                           type="date"
                           className={inputCls}
                           value={stageForm.expectedJoiningDate}
                           onChange={(e) =>
                              setStageForm({
                                 ...stageForm,
                                 expectedJoiningDate: e.target.value,
                              })
                           }
                        />
                     </Field>
                  )}

                  {activeStageFields.includes("visaRef") && (
                     <Field label="Visa Application Ref / Status">
                        <input
                           className={inputCls}
                           placeholder="e.g. Entry permit #..."
                           value={stageForm.visaRef}
                           onChange={(e) =>
                              setStageForm({
                                 ...stageForm,
                                 visaRef: e.target.value,
                              })
                           }
                        />
                     </Field>
                  )}

                  {activeStageFields.includes("ticketStatus") && (
                     <Field label="Ticket / Airline Info">
                        <input
                           className={inputCls}
                           placeholder="e.g. Requested for 15th"
                           value={stageForm.ticketStatus}
                           onChange={(e) =>
                              setStageForm({
                                 ...stageForm,
                                 ticketStatus: e.target.value,
                              })
                           }
                        />
                     </Field>
                  )}

                  {activeStageFields.includes("travelDate") && (
                     <Field label="Travel Date *">
                        <input
                           type="date"
                           className={inputCls}
                           value={stageForm.travelDate}
                           onChange={(e) =>
                              setStageForm({
                                 ...stageForm,
                                 travelDate: e.target.value,
                              })
                           }
                        />
                     </Field>
                  )}

                  {activeStageFields.includes("pickupDetails") && (
                     <Field label="Pickup Allocation Details *">
                        <input
                           className={inputCls}
                           placeholder="Driver name, airport terminal, time..."
                           value={stageForm.pickupDetails}
                           onChange={(e) =>
                              setStageForm({
                                 ...stageForm,
                                 pickupDetails: e.target.value,
                              })
                           }
                        />
                     </Field>
                  )}

                  {activeStageFields.includes("joinedDate") && (
                     <Field label="Actual Joined Date">
                        <input
                           type="date"
                           className={inputCls}
                           value={stageForm.joinedDate}
                           onChange={(e) =>
                              setStageForm({
                                 ...stageForm,
                                 joinedDate: e.target.value,
                              })
                           }
                        />
                     </Field>
                  )}

                  <Field
                     label={
                        REASON_REQUIRED_STATUSES.includes(targetStatus)
                           ? "Reason (required, min 5 chars) *"
                           : "Note / Remarks"
                     }
                  >
                     <input
                        className={inputCls}
                        placeholder="Add remarks..."
                        value={stageForm.note}
                        onChange={(e) =>
                           setStageForm({ ...stageForm, note: e.target.value })
                        }
                     />
                  </Field>
               </div>

               {sErr && <p className="text-sm text-rose-700">{sErr}</p>}

               <div className="flex gap-2">
                  <button className={btnPrimary} disabled={savingStatus}>
                     {savingStatus ? "Saving..." : "Save Update"}
                  </button>
                  <button
                     type="button"
                     className={btnGhost}
                     onClick={() => {
                        setTargetStatus(cand.status);
                        setEditingStage(false);
                        setSErr("");
                     }}
                  >
                     Cancel
                  </button>
               </div>
            </form>
         )}

         {open && (
            <div className="grid gap-6 border-t border-slate-100 bg-slate-50 p-5 md:grid-cols-2">
               <div>
                  <h3 className="mb-3 text-sm font-semibold">
                     Status timeline
                  </h3>
                  <ol className="space-y-3 border-l-2 border-slate-200 pl-4">
                     {history.map((h, i) => (
                        <li key={i} className="relative text-sm">
                           <span className="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full bg-indigo-500" />
                           <div className="flex flex-wrap items-center gap-2">
                              {h.from && (
                                 <>
                                    <Badge>{h.from}</Badge>
                                    <span className="text-slate-400">→</span>
                                 </>
                              )}
                              <Badge>{h.to}</Badge>
                           </div>
                           <p className="mt-1 text-xs text-slate-500">
                              {h.by}
                              {h.at
                                 ? ` · ${new Date(h.at.seconds * 1000).toLocaleString()}`
                                 : ""}
                           </p>
                           {h.note && (
                              <p className="mt-0.5 text-xs italic text-slate-600">
                                 &quot;{h.note}&quot;
                              </p>
                           )}
                        </li>
                     ))}
                  </ol>
               </div>

               <div>
                  <h3 className="mb-3 text-sm font-semibold">BGV documents</h3>
                  {canUpload ? (
                     <div className="flex gap-2">
                        <select
                           className={`${inputCls} max-w-[180px]`}
                           value={docType}
                           onChange={(e) => setDocType(e.target.value)}
                        >
                           {UPLOAD_TYPES.map((t) => (
                              <option key={t}>{t}</option>
                           ))}
                        </select>
                        <label className="cursor-pointer rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700">
                           Upload
                           <input
                              type="file"
                              className="hidden"
                              accept=".pdf,.doc,.docx,image/*,application/pdf"
                              onChange={upload}
                           />
                        </label>
                     </div>
                  ) : (
                     <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                        BGV documents unlock once Axxon moves this candidate to
                        &quot;Interview requested&quot; or later.
                     </p>
                  )}
                  {msg && <p className="mt-2 text-xs text-slate-600">{msg}</p>}
                  <ul className="mt-3 space-y-2">
                     {docs.map((d, i) => (
                        <li
                           key={i}
                           className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                        >
                           <div className="min-w-0">
                              <p className="truncate font-medium">
                                 {d.fileName}
                              </p>
                              <p className="text-xs text-slate-500">
                                 {d.docType}
                              </p>
                           </div>
                           <button
                              type="button"
                              onClick={() => view(d.path)}
                              className="text-indigo-600 hover:underline"
                           >
                              View
                           </button>
                        </li>
                     ))}
                     {docs.length === 0 && (
                        <li className="text-sm text-slate-500">
                           No documents uploaded yet.
                        </li>
                     )}
                  </ul>
               </div>
            </div>
         )}
      </Card>
   );
}
