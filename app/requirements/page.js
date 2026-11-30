"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import AgencyPicker from "../components/AgencyPicker";
// import { useSearchParams } from "next/navigation";
import {
   collection,
   addDoc,
   doc,
   writeBatch,
   query,
   where,
   getDocs,
   serverTimestamp,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useUser } from "../../lib/useUser";
import { useData, countBy } from "../../lib/useData";
import { CATEGORIES } from "../../lib/constants";
import AppShell from "../components/AppShell";
import {
   Card,
   Badge,
   FullLoader,
   inputCls,
   btnPrimary,
   btnGhost,
} from "../components/ui";

export default function Requirements() {
   const { user, profile, loading } = useUser();
   const { reqs, cands, ready, reload } = useData(profile);
   //    const params = useSearchParams();
   const [show, setShow] = useState(false);
   const [search, setSearch] = useState("");
   const [form, setForm] = useState({
      title: "",
      category: CATEGORIES[0],
      openings: 1,
      location: "",
      description: "",
      commission: "",
      closingDate: "",
      startDate: "",
      slotsPerAgency: 3,
   });
   const [vendors, setVendors] = useState([]);
   const [picked, setPicked] = useState([]);

   useEffect(() => {
      if (profile?.role !== "staffing") return;
      getDocs(
         query(
            collection(db, "companies"),
            where("type", "in", ["agency", "vendor"]),
         ),
      ).then((s) => setVendors(s.docs.map((d) => ({ id: d.id, ...d.data() }))));
   }, [profile]);

   function togglePick(id) {
      setPicked(
         picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id],
      );
   }

   //    useEffect(() => {
   //       if (params.get("new")) setShow(true);
   //    }, [params]);
   useEffect(() => {
      if (new URLSearchParams(window.location.search).get("new")) setShow(true);
   }, []);

   async function add(e) {
      e.preventDefault();
      if (!form.title) return;
      const { doDonts, ...rest } = form; // do's and don'ts must NOT go in the public requirement document
      const rref = await addDoc(collection(db, "requirements"), {
         ...rest,
         openings: Number(form.openings),
         commission: Number(form.commission) || 0,
         slotsPerAgency: Number(form.slotsPerAgency) || 3,
         companyId: profile.companyId,
         status: "Open",
         agencyIds: picked,
         createdBy: user.email,
         createdAt: serverTimestamp(),
      });
      const b = writeBatch(db);
      picked.forEach((id) =>
         b.set(doc(db, "requirements", rref.id, "assignments", id), {
            status: "Invited",
            invitedAt: serverTimestamp(),
            responseDeadline: form.inviteDeadline || "",
            agencyName: vendors.find((v) => v.id === id)?.name || id,
         }),
      );
      b.set(doc(db, "requirements", rref.id, "private", "guidelines"), {
         doDonts,
         updatedAt: serverTimestamp(),
      });
      await b.commit();
      setForm({
         ...form,
         title: "",
         location: "",
         description: "",
         commission: "",
         closingDate: "",
         startDate: "",
         inviteDeadline: "",
         doDonts: "",
      });
      setShow(false);
      setPicked([]);
      reload();
   }

   if (loading || !ready) return <FullLoader />;
   const filtered = reqs.filter((r) =>
      r.title.toLowerCase().includes(search.toLowerCase()),
   );

   return (
      <AppShell
         user={user}
         title="Requirements"
         subtitle="All hiring needs for your company"
         actions={
            profile.role === "staffing" && (
               <button className={btnPrimary} onClick={() => setShow(!show)}>
                  {show ? "Cancel" : "+ New requirement"}
               </button>
            )
         }
      >
         {/* {show && profile.role === "staffing" && (
            <Card className="p-5">
               <form onSubmit={add} className="grid gap-3 md:grid-cols-6">
                  <input
                     className={`${inputCls} md:col-span-2`}
                     placeholder="Title (e.g. Senior Electrician)"
                     required
                     value={form.title}
                     onChange={(e) =>
                        setForm({ ...form, title: e.target.value })
                     }
                  />
                  <select
                     className={inputCls}
                     value={form.category}
                     onChange={(e) =>
                        setForm({ ...form, category: e.target.value })
                     }
                  >
                     {CATEGORIES.map((c) => (
                        <option key={c}>{c}</option>
                     ))}
                  </select>
                  <input
                     className={inputCls}
                     type="number"
                     min="1"
                     placeholder="Openings"
                     value={form.openings}
                     onChange={(e) =>
                        setForm({ ...form, openings: e.target.value })
                     }
                  />
                  <input
                     className={inputCls}
                     placeholder="Location"
                     value={form.location}
                     onChange={(e) =>
                        setForm({ ...form, location: e.target.value })
                     }
                  />
                  <button className={btnPrimary}>Create</button>
               </form>
            </Card>
         )} */}
         {show && profile.role === "staffing" && (
            <Card className="p-5">
               <form onSubmit={add} className="space-y-4">
                  <div className="grid gap-3 md:grid-cols-4">
                     <div className="md:col-span-2">
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                           Title
                        </label>
                        <input
                           className={inputCls}
                           placeholder="e.g. Senior Electrician"
                           required
                           value={form.title}
                           onChange={(e) =>
                              setForm({ ...form, title: e.target.value })
                           }
                        />
                     </div>
                     <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                           Category
                        </label>
                        <select
                           className={inputCls}
                           value={form.category}
                           onChange={(e) =>
                              setForm({ ...form, category: e.target.value })
                           }
                        >
                           {CATEGORIES.map((c) => (
                              <option key={c}>{c}</option>
                           ))}
                        </select>
                     </div>
                     <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                           Location
                        </label>
                        <input
                           className={inputCls}
                           value={form.location}
                           onChange={(e) =>
                              setForm({ ...form, location: e.target.value })
                           }
                        />
                     </div>
                  </div>

                  <div>
                     <label className="mb-1 block text-xs font-medium text-slate-600">
                        Full job description
                     </label>
                     <textarea
                        className={inputCls}
                        rows={5}
                        placeholder="Responsibilities, skills, experience, salary range..."
                        value={form.description}
                        onChange={(e) =>
                           setForm({ ...form, description: e.target.value })
                        }
                     />
                  </div>

                  <div className="grid gap-3 md:grid-cols-5">
                     <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                           No. of positions
                        </label>
                        <input
                           className={inputCls}
                           type="number"
                           min="1"
                           value={form.openings}
                           onChange={(e) =>
                              setForm({ ...form, openings: e.target.value })
                           }
                        />
                     </div>
                     <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                           Slots per agency
                        </label>
                        <input
                           className={inputCls}
                           type="number"
                           min="1"
                           value={form.slotsPerAgency}
                           onChange={(e) =>
                              setForm({
                                 ...form,
                                 slotsPerAgency: e.target.value,
                              })
                           }
                        />
                     </div>
                     <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                           Commission (%)
                        </label>
                        <input
                           className={inputCls}
                           type="number"
                           min="0"
                           step="0.1"
                           value={form.commission}
                           onChange={(e) =>
                              setForm({ ...form, commission: e.target.value })
                           }
                        />
                     </div>
                     <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                           Submission deadline
                        </label>
                        <input
                           className={inputCls}
                           type="date"
                           value={form.closingDate}
                           onChange={(e) =>
                              setForm({ ...form, closingDate: e.target.value })
                           }
                        />
                     </div>
                     <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                           Expected start date
                        </label>
                        <input
                           className={inputCls}
                           type="date"
                           value={form.startDate}
                           onChange={(e) =>
                              setForm({ ...form, startDate: e.target.value })
                           }
                        />
                     </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-4">
                     <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                           Agency response deadline
                        </label>
                        <input
                           className={inputCls}
                           type="date"
                           value={form.inviteDeadline}
                           onChange={(e) =>
                              setForm({
                                 ...form,
                                 inviteDeadline: e.target.value,
                              })
                           }
                        />
                     </div>
                     <div className="md:col-span-3">
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                           {
                              "Do's and don'ts for submission (agencies see this only after accepting)"
                           }
                        </label>
                        <textarea
                           className={inputCls}
                           rows={3}
                           value={form.doDonts}
                           onChange={(e) =>
                              setForm({ ...form, doDonts: e.target.value })
                           }
                        />
                     </div>
                  </div>

                  <div className="max-w-sm">
                     <label className="mb-1 block text-xs font-medium text-slate-600">
                        Assign to agencies
                     </label>
                     <AgencyPicker
                        agencies={vendors}
                        value={picked}
                        onChange={setPicked}
                     />
                  </div>

                  <button className={btnPrimary}>Create requirement</button>
               </form>
            </Card>
         )}
         <input
            className={`${inputCls} max-w-xs`}
            placeholder="Search requirements..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
         />

         <Card className="overflow-x-auto">
            <table className="w-full text-sm">
               <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                     <th className="px-5 py-3">Requirement</th>
                     <th>Category</th>
                     <th>Location</th>
                     {profile.role === "staffing" && <th>Agency</th>}{" "}
                     <th className="text-center">Openings</th>
                     <th className="text-center">Submitted</th>
                     <th className="text-center">Joined</th>
                     <th>Status</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-slate-100">
                  {filtered.map((r) => {
                     const rc = cands.filter((c) => c.requirementId === r.id);
                     return (
                        <tr key={r.id} className="transition hover:bg-slate-50">
                           <td className="px-5 py-3">
                              <Link
                                 href={`/requirements/${r.id}`}
                                 className="font-medium text-indigo-600 hover:underline"
                              >
                                 {r.title}
                              </Link>
                           </td>
                           <td>{r.category}</td>
                           <td>{r.location || "-"}</td>

                           {profile.role === "staffing" && (
                              <td>
                                 {(r.agencyIds || []).length === 0
                                    ? "-"
                                    : (r.agencyIds || [])
                                         .map(
                                            (id) =>
                                               vendors.find((v) => v.id === id)
                                                  ?.name || id,
                                         )
                                         .join(", ")}
                              </td>
                           )}
                           <td className="text-center">{r.openings}</td>
                           <td className="text-center">{rc.length}</td>
                           <td className="text-center">
                              {countBy(rc, "Joined")}
                           </td>
                           <td>
                              <Badge>{r.status || "Open"}</Badge>
                           </td>
                        </tr>
                     );
                  })}
               </tbody>
            </table>
            {filtered.length === 0 && (
               <p className="p-8 text-center text-sm text-slate-500">
                  No requirements found.
               </p>
            )}
         </Card>
      </AppShell>
   );
}
