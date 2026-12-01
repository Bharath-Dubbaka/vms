"use client";
import { useState } from "react";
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
import { DOC_TYPES, NEXT_STATUS } from "../../../lib/constants";
import { fileError } from "../../../lib/validate";
import { notify } from "../../../lib/notify";
import {
   Card,
   Badge,
   STATUS_STYLES,
   inputCls,
   initials,
} from "../../components/ui";

const UPLOAD_TYPES = DOC_TYPES.filter((t) => t !== "Resume");
const UNLOCKED = ["Shortlisted", "Interview", "Offered", "Joined"];

export default function CandidateCard({ cand, user, profile, onChange }) {
   const [open, setOpen] = useState(false);
   const [history, setHistory] = useState([]);
   const [docs, setDocs] = useState([]);
   const [note, setNote] = useState("");
   const [docType, setDocType] = useState(UPLOAD_TYPES[0]);
   const [msg, setMsg] = useState("");
   const [sErr, setSErr] = useState("");

   const isStaff = profile.role === "staffing";
   const canUpload = isStaff || UNLOCKED.includes(cand.status);
   const next = NEXT_STATUS[cand.status] || [];
   const link = `/requirements/${cand.requirementId}`;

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

   async function changeStatus(to) {
      if (to === cand.status) return;
      setSErr("");
      if (!next.includes(to)) {
         setSErr(
            `A candidate can't move from ${cand.status} to ${to}. Next allowed: ${next.join(", ") || "none"}.`,
         );
         return;
      }
      if (to === "Rejected" && note.trim().length < 5) {
         setSErr(
            "Add a reason (at least 5 characters) in the note box before rejecting.",
         );
         return;
      }
      try {
         await updateDoc(doc(db, "candidates", cand.id), { status: to });
         await addDoc(collection(db, "candidates", cand.id, "updates"), {
            from: cand.status,
            to,
            note: note.trim(),
            by: user.email,
            at: serverTimestamp(),
         });
         if (cand.agencyId && cand.agencyId !== cand.companyId)
            notify(
               cand.agencyId,
               `${cand.name}: ${cand.status} → ${to}`,
               note.trim(),
               link,
            );
         setNote("");
         onChange();
         if (open) loadDetails();
      } catch (e) {
         setSErr(
            "Couldn't update the status: " +
               e.message.replace("Firebase: ", ""),
         );
      }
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
               : "Documents can be uploaded after Axxon shortlists this candidate.",
         );
      }
   }

   async function view(path) {
      window.open(await getDownloadURL(ref(storage, path)), "_blank");
   }

   return (
      <Card className="overflow-hidden">
         <div className="flex flex-wrap items-center gap-4 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
               {initials(cand.name)}
            </span>
            <div className="min-w-0 flex-1">
               <p className="font-medium">{cand.name}</p>
               <p className="truncate text-sm text-slate-500">
                  {[cand.email, cand.phone].filter(Boolean).join(" · ") ||
                     "No contact details"}
               </p>
               {isStaff && cand.agencyId && (
                  <p className="text-xs text-slate-400">
                     Submitted by {cand.agencyId}
                  </p>
               )}
            </div>

            {isStaff && next.length > 0 && (
               <input
                  className={`${inputCls} w-full md:max-w-[220px]`}
                  placeholder="Note (required to reject)"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
               />
            )}

            {isStaff && next.length > 0 ? (
               <select
                  value={cand.status}
                  onChange={(e) => changeStatus(e.target.value)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset outline-none ${STATUS_STYLES[cand.status]}`}
               >
                  <option value={cand.status}>{cand.status}</option>
                  {next.map((s) => (
                     <option key={s} value={s}>
                        {s}
                     </option>
                  ))}
               </select>
            ) : (
               <Badge>{cand.status}</Badge>
            )}

            <button
               onClick={toggle}
               className="text-sm text-indigo-600 hover:underline"
            >
               {open ? "Hide" : "Details"}
            </button>
         </div>
         {sErr && <p className="px-4 pb-3 text-sm text-rose-700">{sErr}</p>}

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
                           <div className="flex items-center gap-2">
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
                           className={`${inputCls} max-w-[160px]`}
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
                        Other BGV documents can be uploaded once Axxon
                        shortlists this candidate.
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
