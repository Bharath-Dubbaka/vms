"use client";
import { useEffect, useState } from "react";
import {
   collection,
   query,
   where,
   getDocs,
   doc,
   setDoc,
   updateDoc,
   writeBatch,
   serverTimestamp,
} from "firebase/firestore";
import { db } from "../../../lib/firebase";
import { isOverdue, FINAL_STATUSES } from "../../../lib/constants";
import { notify, notifyMany } from "../../../lib/notify";
import { todayStr } from "../../../lib/validate";
import { Card, Badge, btnPrimary, btnGhost } from "../../components/ui";
import AgencyPicker from "../../components/AgencyPicker";
import RecruiterPicker from "../../components/RecruiterPicker";

export default function AgencyAssign({
   req,
   recruiters = [],
   cands = [],
   onChange,
}) {
   const [agencies, setAgencies] = useState([]);
   const [assigns, setAssigns] = useState({});
   const [draftAg, setDraftAg] = useState(req.agencyIds || []);
   const [draftRec, setDraftRec] = useState(req.recruiterIds || []);
   const [saving, setSaving] = useState(false);
   const [msg, setMsg] = useState("");

   const curAg = req.agencyIds || [];
   const curRec = req.recruiterIds || [];
   const curAgKey = JSON.stringify(curAg);
   const curRecKey = JSON.stringify(curRec);

   useEffect(() => {
      setDraftAg(curAg);
   }, [curAgKey]);

   useEffect(() => {
      setDraftRec(curRec);
   }, [curRecKey]);

   async function loadAssigns() {
      const s = await getDocs(
         collection(db, "requirements", req.id, "assignments"),
      );
      const m = {};
      s.docs.forEach((d) => (m[d.id] = d.data()));
      setAssigns(m);
   }

   useEffect(() => {
      getDocs(
         query(
            collection(db, "companies"),
            where("type", "in", ["agency", "vendor"]),
         ),
      ).then((s) =>
         setAgencies(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
      );
      loadAssigns();
   }, [req.id]);

   const nameOf = (id) => agencies.find((a) => a.id === id)?.name || id;
   const recNameOf = (id) => recruiters.find((r) => r.id === id)?.name || id;

   const addedAg = draftAg.filter((x) => !curAg.includes(x));
   const removedAg = curAg.filter((x) => !draftAg.includes(x));
   const addedRec = draftRec.filter((x) => !curRec.includes(x));
   const removedRec = curRec.filter((x) => !draftRec.includes(x));
   const changed =
      addedAg.length > 0 ||
      removedAg.length > 0 ||
      addedRec.length > 0 ||
      removedRec.length > 0;

   const newAssign = (id) => ({
      status: "Invited",
      invitedAt: serverTimestamp(),
      responseDeadline: req.inviteDeadline || "",
      agencyName: nameOf(id),
   });

   async function saveChanges() {
      setMsg("");
      const blockedId = removedAg.find((id) =>
         cands.some((c) => c.agencyId === id && c.sourceType !== "internal"),
      );
      if (blockedId) {
         setMsg(
            `${nameOf(blockedId)} has already submitted candidates and can't be removed from this requirement.`,
         );
         return;
      }

      const lines = [];
      if (addedAg.length)
         lines.push(`Invite agencies: ${addedAg.map(nameOf).join(", ")}`);
      if (removedAg.length)
         lines.push(
            `Remove agencies: ${removedAg.map((id) => `${nameOf(id)} (${assigns[id]?.status || "no response"})`).join(", ")}`,
         );
      if (addedRec.length)
         lines.push(
            `Assign internal recruiters: ${addedRec.map(recNameOf).join(", ")}`,
         );
      if (removedRec.length)
         lines.push(
            `Unassign internal recruiters: ${removedRec.map(recNameOf).join(", ")}`,
         );

      if (!window.confirm(lines.join("\n\n") + "\n\nSave these changes?"))
         return;

      setSaving(true);
      try {
         const b = writeBatch(db);
         b.update(doc(db, "requirements", req.id), {
            agencyIds: draftAg,
            recruiterIds: draftRec,
         });
         addedAg.forEach((id) =>
            b.set(
               doc(db, "requirements", req.id, "assignments", id),
               newAssign(id),
            ),
         );
         removedAg.forEach((id) =>
            b.delete(doc(db, "requirements", req.id, "assignments", id)),
         );
         await b.commit();

         if (addedAg.length) {
            notifyMany(
               addedAg,
               "New requirement invitation",
               `${req.title}. Respond by ${req.inviteDeadline || "the deadline"}.`,
               `/requirements/${req.id}`,
            );
         }
         if (removedAg.length) {
            notifyMany(
               removedAg,
               "Requirement withdrawn",
               `${req.title} is no longer assigned to you.`,
               "/dashboard",
            );
         }
         await loadAssigns();
         onChange();
      } catch (e) {
         setMsg("Couldn't save: " + e.message.replace("Firebase: ", ""));
      }
      setSaving(false);
   }

   async function sendInvite(id) {
      if (!window.confirm(`Send an invitation to ${nameOf(id)}?`)) return;
      await setDoc(
         doc(db, "requirements", req.id, "assignments", id),
         newAssign(id),
      );
      notify(
         id,
         "New requirement invitation",
         `${req.title}. Respond by ${req.inviteDeadline || "the deadline"}.`,
         `/requirements/${req.id}`,
      );
      loadAssigns();
   }

   async function reinvite(id) {
      const d = window.prompt(
         `Re-invite ${nameOf(id)}. New response deadline (YYYY-MM-DD):`,
         req.inviteDeadline || "",
      );
      if (d === null) return;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d < todayStr()) {
         window.alert(
            "Enter a valid date in the format YYYY-MM-DD that is not in the past.",
         );
         return;
      }
      await updateDoc(doc(db, "requirements", req.id, "assignments", id), {
         status: "Invited",
         denyReason: "",
         respondedAt: null,
         invitedAt: serverTimestamp(),
         responseDeadline: d,
      });
      notify(
         id,
         "You have been re-invited",
         `${req.title}. Respond by ${d}.`,
         `/requirements/${req.id}`,
      );
      loadAssigns();
   }

   const slots = req.slotsPerAgency || 3;
   const used = (id) =>
      cands.filter(
         (c) =>
            c.agencyId === id &&
            c.sourceType !== "internal" &&
            ![
               "Interview Rejected",
               "Offer Declined",
               "Backout / Dropped",
            ].includes(c.status),
      ).length;

   return (
      <Card className="space-y-4 p-5">
         <h2 className="font-semibold">
            Assigned Agencies & Internal Recruiters
         </h2>

         <div className="grid gap-4 md:grid-cols-2">
            <div>
               <p className="mb-1 text-xs font-medium text-slate-600">
                  Agencies
               </p>
               <AgencyPicker
                  agencies={agencies}
                  value={draftAg}
                  onChange={setDraftAg}
               />
            </div>
            <div>
               <p className="mb-1 text-xs font-medium text-slate-600">
                  Internal Recruiters
               </p>
               <RecruiterPicker
                  recruiters={recruiters}
                  value={draftRec}
                  onChange={setDraftRec}
               />
            </div>
         </div>

         {changed && (
            <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
               <p className="font-medium text-amber-900">Unsaved changes</p>
               {addedAg.length > 0 && (
                  <p>
                     Will invite agencies:{" "}
                     <b>{addedAg.map(nameOf).join(", ")}</b>
                  </p>
               )}
               {removedAg.length > 0 && (
                  <p>
                     Will remove agencies:{" "}
                     <b>{removedAg.map(nameOf).join(", ")}</b>
                  </p>
               )}
               {(addedRec.length > 0 || removedRec.length > 0) && (
                  <p>
                     Internal recruiters updated:{" "}
                     <b>{draftRec.map(recNameOf).join(", ") || "None"}</b>
                  </p>
               )}
               <div className="flex gap-2">
                  <button
                     className={btnPrimary}
                     disabled={saving}
                     onClick={saveChanges}
                  >
                     {saving ? "Saving..." : "Save changes"}
                  </button>
                  <button
                     className={btnGhost}
                     disabled={saving}
                     onClick={() => {
                        setDraftAg(curAg);
                        setDraftRec(curRec);
                        setMsg("");
                     }}
                  >
                     Cancel
                  </button>
               </div>
            </div>
         )}
         {msg && (
            <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
               {msg}
            </p>
         )}

         {curAg.length > 0 && (
            <table className="w-full text-sm">
               <thead className="text-left text-xs uppercase text-slate-500">
                  <tr>
                     <th className="py-2">Agency</th>
                     <th>Response</th>
                     <th>Deadline</th>
                     <th>Slots</th>
                     <th></th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-slate-100">
                  {curAg.map((id) => {
                     const a = assigns[id];
                     return (
                        <tr key={id}>
                           <td className="py-2">
                              {nameOf(id)}
                              {a?.status === "Denied" && a.denyReason && (
                                 <p className="text-xs italic text-slate-500">
                                    Reason: {a.denyReason}
                                 </p>
                              )}
                           </td>
                           <td className="space-x-1">
                              {a ? (
                                 <Badge>{a.status}</Badge>
                              ) : (
                                 <span className="text-slate-400">
                                    No invitation
                                 </span>
                              )}
                              {a && isOverdue(a) && <Badge>Overdue</Badge>}
                           </td>
                           <td>{a?.responseDeadline || "-"}</td>
                           <td>
                              {used(id)}/{slots}
                           </td>
                           <td className="text-right">
                              {!a && (
                                 <button
                                    className="text-indigo-600 hover:underline"
                                    onClick={() => sendInvite(id)}
                                 >
                                    Send invitation
                                 </button>
                              )}
                              {a?.status === "Denied" && (
                                 <button
                                    className="text-indigo-600 hover:underline"
                                    onClick={() => reinvite(id)}
                                 >
                                    Re-invite
                                 </button>
                              )}
                           </td>
                        </tr>
                     );
                  })}
               </tbody>
            </table>
         )}
      </Card>
   );
}
