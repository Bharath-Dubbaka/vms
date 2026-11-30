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
import { Card, Badge } from "../../components/ui";
import AgencyPicker from "../../components/AgencyPicker";

export default function AgencyAssign({ req, cands = [], onChange }) {
   const [agencies, setAgencies] = useState([]);
   const [assigns, setAssigns] = useState({});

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
   const newAssign = (id) => ({
      status: "Invited",
      invitedAt: serverTimestamp(),
      responseDeadline: req.inviteDeadline || "",
      agencyName: nameOf(id),
   });

   async function save(list) {
      const cur = req.agencyIds || [];
      const added = list.filter((x) => !cur.includes(x));
      const removed = cur.filter((x) => !list.includes(x));
      const b = writeBatch(db);
      b.update(doc(db, "requirements", req.id), { agencyIds: list });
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
      await loadAssigns();
      onChange();
   }

   async function sendInvite(id) {
      await setDoc(
         doc(db, "requirements", req.id, "assignments", id),
         newAssign(id),
      );
      loadAssigns();
   }

   async function reinvite(id) {
      const d = window.prompt(
         "New response deadline (YYYY-MM-DD), or leave blank:",
         req.inviteDeadline || "",
      );
      if (d === null) return;
      await updateDoc(doc(db, "requirements", req.id, "assignments", id), {
         status: "Invited",
         denyReason: "",
         respondedAt: null,
         invitedAt: serverTimestamp(),
         responseDeadline: d,
      });
      loadAssigns();
   }

   const ids = req.agencyIds || [];
   const slots = req.slotsPerAgency || 3;
   const used = (id) =>
      cands.filter((c) => c.agencyId === id && c.status !== "Rejected").length;

   return (
      <Card className="space-y-3 p-5">
         <h2 className="font-semibold">Assigned agencies</h2>
         <div className="max-w-sm">
            <AgencyPicker agencies={agencies} value={ids} onChange={save} />
         </div>
         {ids.length > 0 && (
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
                  {ids.map((id) => {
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
