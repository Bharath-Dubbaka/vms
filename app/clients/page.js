"use client";
import { useState } from "react";
import Link from "next/link";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useUser } from "../../lib/useUser";
import { useData, countBy } from "../../lib/useData";
import { STATUS_GROUPS } from "../../lib/constants";
import { slugify } from "../../lib/validate";
import AppShell from "../components/AppShell";
import {
   Card,
   Badge,
   FullLoader,
   inputCls,
   btnPrimary,
} from "../components/ui";

export default function Clients() {
   const { user, profile, loading } = useUser();
   const { reqs, cands, clients, ready, reload } = useData(profile);
   const [name, setName] = useState("");
   const [isInternal, setIsInternal] = useState(false);
   const [saving, setSaving] = useState(false);
   const [msg, setMsg] = useState("");
   const [err, setErr] = useState("");

   if (loading || !ready) return <FullLoader />;
   if (profile.role !== "staffing")
      return <p className="p-8">This page is only for staffing users.</p>;

   async function addClient(e) {
      e.preventDefault();
      setErr("");
      setMsg("");
      const clean = name.trim();
      if (clean.length < 2) {
         setErr("Enter a client name (at least 2 characters).");
         return;
      }
      const id = slugify(clean);
      if (
         clients.some(
            (c) => c.id === id || c.name.toLowerCase() === clean.toLowerCase(),
         )
      ) {
         setErr("A client with this name already exists.");
         return;
      }
      setSaving(true);
      try {
         await setDoc(doc(db, "clients", id), {
            name: clean,
            type: isInternal ? "internal" : "client",
            createdBy: user.email,
            createdAt: serverTimestamp(),
         });
         setName("");
         setIsInternal(false);
         setMsg(`Added client "${clean}".`);
         await reload();
      } catch (e2) {
         setErr(e2.message.replace("Firebase: ", ""));
      }
      setSaving(false);
   }

   return (
      <AppShell
         user={user}
         profile={profile}
         title="Clients"
         subtitle="All external clients and internal divisions with WC / BC activity"
      >
         <Card className="p-5">
            <h2 className="mb-3 font-semibold">Add a new client</h2>
            <form
               onSubmit={addClient}
               className="flex flex-wrap items-center gap-3"
            >
               <input
                  className={`${inputCls} max-w-sm`}
                  placeholder="Client name (e.g. L&T Hydrocarbon)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
               />
               <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                     type="checkbox"
                     checked={isInternal}
                     onChange={(e) => setIsInternal(e.target.checked)}
                  />
                  Internal division
               </label>
               <button className={btnPrimary} disabled={saving}>
                  {saving ? "Adding..." : "+ Add Client"}
               </button>
            </form>
            {err && <p className="mt-2 text-sm text-rose-600">{err}</p>}
            {msg && <p className="mt-2 text-sm text-emerald-700">{msg}</p>}
         </Card>

         <Card className="overflow-x-auto">
            <table className="w-full text-sm">
               <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                     <th className="px-5 py-3">Client</th>
                     <th>Type</th>
                     <th className="text-center">WC Reqs</th>
                     <th className="text-center">BC Reqs</th>
                     <th className="text-center">Openings</th>
                     <th className="text-center">Submissions</th>
                     <th className="text-center">Paperworks</th>
                     <th className="text-center">Joined</th>
                     <th></th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-slate-100">
                  {clients.map((cl) => {
                     const creqs = reqs.filter((r) => r.clientId === cl.id);
                     const ccands = cands.filter(
                        (c) =>
                           c.clientId === cl.id ||
                           creqs.some((r) => r.id === c.requirementId),
                     );
                     return (
                        <tr key={cl.id} className="hover:bg-slate-50">
                           <td className="px-5 py-3">
                              <p className="font-medium">{cl.name}</p>
                              <p className="text-xs text-slate-400">{cl.id}</p>
                           </td>
                           <td>
                              <Badge>
                                 {cl.type === "internal"
                                    ? "Internal"
                                    : "Agency"}
                              </Badge>
                           </td>
                           <td className="text-center">
                              {
                                 creqs.filter(
                                    (r) =>
                                       (r.collarType || r.category) === "WC",
                                 ).length
                              }
                           </td>
                           <td className="text-center">
                              {
                                 creqs.filter(
                                    (r) =>
                                       (r.collarType || r.category) === "BC",
                                 ).length
                              }
                           </td>
                           <td className="text-center">
                              {creqs.reduce(
                                 (s, r) => s + Number(r.openings || 0),
                                 0,
                              )}
                           </td>
                           <td className="text-center">{ccands.length}</td>
                           <td className="text-center">
                              {
                                 ccands.filter((c) =>
                                    STATUS_GROUPS.paperworks.includes(c.status),
                                 ).length
                              }
                           </td>
                           <td className="text-center font-medium text-emerald-700">
                              {countBy(ccands, "Joined")}
                           </td>
                           <td className="pr-5 text-right">
                              <Link
                                 href="/requirements"
                                 className="text-xs text-indigo-600 hover:underline"
                              >
                                 View reqs →
                              </Link>
                           </td>
                        </tr>
                     );
                  })}
               </tbody>
            </table>
         </Card>
      </AppShell>
   );
}
