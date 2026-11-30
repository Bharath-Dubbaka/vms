"use client";
import { useEffect, useState } from "react";
import {
   collection,
   query,
   where,
   getDocs,
   doc,
   updateDoc,
} from "firebase/firestore";
import { db } from "../../../lib/firebase";
import { Card } from "../../components/ui";
import AgencyPicker from "../../components/AgencyPicker";

export default function AgencyAssign({ req, cands = [], onChange }) {
   const [agencies, setAgencies] = useState([]);

   useEffect(() => {
      getDocs(
         query(
            collection(db, "companies"),
            where("type", "in", ["agency", "vendor"]),
         ),
      ).then((s) =>
         setAgencies(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
      );
   }, []);

   async function save(list) {
      await updateDoc(doc(db, "requirements", req.id), { agencyIds: list });
      onChange();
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
            <ul className="divide-y divide-slate-100 text-sm">
               {ids.map((id) => (
                  <li key={id} className="flex justify-between py-1.5">
                     <span>
                        {agencies.find((a) => a.id === id)?.name || id}
                     </span>
                     <span className="text-slate-500">
                        {used(id)}/{slots} slots used
                     </span>
                  </li>
               ))}
            </ul>
         )}
      </Card>
   );
}
