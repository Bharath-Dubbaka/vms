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
import { isOverdue } from "../../../lib/constants";
import { notify, notifyMany } from "../../../lib/notify";
import { todayStr } from "../../../lib/validate";
import { Card, Badge, btnPrimary, btnGhost } from "../../components/ui";
import AgencyPicker from "../../components/AgencyPicker";

export default function AgencyAssign({ req, cands = [], onChange }) {
   const [agencies, setAgencies] = useState([]);
   const [assigns, setAssigns] = useState({});
   const [draft, setDraft] = useState(req.agencyIds || []);
   const [saving, setSaving] = useState(false);
   const [msg, setMsg] = useState("");

   const cur = req.agencyIds || [];
   const curKey = JSON.stringify(cur);

   // whenever the saved list changes, reset the draft to match
   useEffect(() => {
      setDraft(cur);
   }, [curKey]);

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
   const added = draft.filter((x) => !cur.includes(x));
   const removed = cur.filter((x) => !draft.includes(x));
   const changed = added.length > 0 || removed.length > 0;

   const newAssign = (id) => ({
      status: "Invited",
      invitedAt: serverTimestamp(),
      responseDeadline: req.inviteDeadline || "",
      agencyName: nameOf(id),
   });

   async function saveChanges() {
      setMsg("");
      const blockedId = removed.find((id) =>
         cands.some((c) => c.agencyId === id),
      );
      if (blockedId) {
         setMsg(
            `${nameOf(blockedId)} has already submitted candidates and can't be removed from this requirement.`,
         );
         return;
      }
      const lines = [];
      if (added.length) lines.push(`Invite: ${added.map(nameOf).join(", ")}`);
      if (removed.length)
         lines.push(
            `Remove: ${removed.map((id) => `${nameOf(id)} (${assigns[id]?.status || "no response"})`).join(", ")}. Their invitation and response will be deleted.`,
         );
      if (!window.confirm(lines.join("\n\n") + "\n\nSave these changes?"))
         return;

      setSaving(true);
      try {
         const b = writeBatch(db);
         b.update(doc(db, "requirements", req.id), { agencyIds: draft });
         added.forEach((id) =>
            b.set(
               doc(db, "requirements", req.id, "assignments", id),
               newAssign(id),
            ),
         );
         removed.forEach((id) =>
            b.delete(doc(db, "requirements", req.id, "assignments", id)),
         );
         await b.commit();
         notifyMany(
            added,
            "New requirement invitation",
            `${req.title}. Respond by ${req.inviteDeadline || "the deadline"}.`,
            `/requirements/${req.id}`,
         );
         notifyMany(
            removed,
            "Requirement withdrawn",
            `${req.title} is no longer assigned to you.`,
            "/dashboard",
         );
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
      cands.filter((c) => c.agencyId === id && c.status !== "Rejected").length;

   return (
      <Card className="space-y-3 p-5">
         <h2 className="font-semibold">Assigned agencies</h2>

         <div className="max-w-sm">
            <AgencyPicker
               agencies={agencies}
               value={draft}
               onChange={setDraft}
            />
         </div>

         {changed && (
            <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
               <p className="font-medium text-amber-900">Unsaved changes</p>
               {added.length > 0 && (
                  <p>
                     Will invite: <b>{added.map(nameOf).join(", ")}</b>
                  </p>
               )}
               {removed.length > 0 && (
                  <p>
                     Will remove: <b>{removed.map(nameOf).join(", ")}</b>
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
                        setDraft(cur);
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

         {cur.length > 0 && (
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
                  {cur.map((id) => {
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
