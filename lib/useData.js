"use client";
import { useEffect, useState, useCallback } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "./firebase";
import { DEFAULT_CLIENTS, INTERNAL_RECRUITERS } from "./constants";

export function useData(profile) {
   const [reqs, setReqs] = useState([]);
   const [cands, setCands] = useState([]);
   const [clients, setClients] = useState(DEFAULT_CLIENTS);
   const [recruiters, setRecruiters] = useState(INTERNAL_RECRUITERS);
   const [agencies, setAgencies] = useState([]);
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

      const [rList, cList, clList, recList, agList] = await Promise.all([
         safe(reqQ, "requirements"),
         safe(candQ, "candidates"),
         safe(collection(db, "clients"), "clients"),
         safe(collection(db, "recruiters"), "recruiters"),
         isAgency
            ? Promise.resolve([])
            : safe(
                 query(
                    collection(db, "companies"),
                    where("type", "in", ["agency", "vendor"]),
                 ),
                 "agencies",
              ),
      ]);

      setReqs(rList);
      setCands(cList);
      setClients(
         clList.length
            ? clList.sort((a, b) => a.name.localeCompare(b.name))
            : DEFAULT_CLIENTS,
      );
      setRecruiters(recList.length ? recList : INTERNAL_RECRUITERS);
      setAgencies(agList.sort((a, b) => a.name.localeCompare(b.name)));
      setReady(true);
   }, [profile]);

   useEffect(() => {
      reload();
   }, [reload]);

   return { reqs, cands, clients, recruiters, agencies, ready, reload };
}

export const countBy = (list, status) =>
   list.filter((c) => c.status === status).length;
export const pct = (a, b) => (b ? Math.round((a / b) * 100) + "%" : "0%");
