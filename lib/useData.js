"use client";
import { useEffect, useState, useCallback } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "./firebase";

export function useData(profile) {
   const [reqs, setReqs] = useState([]);
   const [cands, setCands] = useState([]);
   const [ready, setReady] = useState(false);

   const reload = useCallback(async () => {
      if (!profile) return;
      const isAgency = profile.role === "agency";
      const reqQ = isAgency
         ? query(
              collection(db, "requirements"),
              where("agencyIds", "array-contains", profile.companyId),
           )
         : query(
              collection(db, "requirements"),
              where("companyId", "==", profile.companyId),
           );
      const candQ = isAgency
         ? query(
              collection(db, "candidates"),
              where("agencyId", "==", profile.companyId),
           )
         : query(
              collection(db, "candidates"),
              where("companyId", "==", profile.companyId),
           );

      const safe = async (q, label) => {
         try {
            const s = await getDocs(q);
            return s.docs.map((d) => ({ id: d.id, ...d.data() }));
         } catch (e) {
            console.error(
               label + " query failed:",
               e.message,
               "profile:",
               profile,
            );
            return [];
         }
      };
      setReqs(await safe(reqQ, "requirements"));
      setCands(await safe(candQ, "candidates"));
      setReady(true);
   }, [profile]);

   useEffect(() => {
      reload();
   }, [reload]);

   return { reqs, cands, ready, reload };
}

export const countBy = (list, status) =>
   list.filter((c) => c.status === status).length;
export const pct = (a, b) => (b ? Math.round((a / b) * 100) + "%" : "0%");
