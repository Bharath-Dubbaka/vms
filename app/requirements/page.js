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
   Field,
   ic,
} from "../components/ui";
import { notifyMany } from "../../lib/notify";
import { todayStr } from "../../lib/validate";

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
      inviteDeadline: "",
      doDonts: "",
   });
   const [vendors, setVendors] = useState([]);
   const [picked, setPicked] = useState([]);
   const [errors, setErrors] = useState({});
   const [saveErr, setSaveErr] = useState("");
   const [saving, setSaving] = useState(false);
   const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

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

   function validate() {
      const e = {};
      const t = todayStr();
      const whole = (v) => Number.isInteger(Number(v)) && Number(v) >= 1;
      if (form.title.trim().length < 3)
         e.title = "Enter a title (at least 3 characters).";
      if (!form.location.trim()) e.location = "Enter the work location.";
      if (form.description.trim().length < 20)
         e.description = "Add a job description (at least 20 characters).";
      if (!whole(form.openings))
         e.openings = "Enter a whole number, 1 or more.";
      if (!whole(form.slotsPerAgency))
         e.slotsPerAgency = "Enter a whole number, 1 or more.";
      if (
         form.commission === "" ||
         Number(form.commission) < 0 ||
         Number(form.commission) > 100
      )
         e.commission = "Enter a value between 0 and 100.";
      if (!form.closingDate) e.closingDate = "Select the submission deadline.";
      else if (form.closingDate < t)
         e.closingDate = "Deadline can't be in the past.";
      if (!form.startDate) e.startDate = "Select the expected start date.";
      else if (form.closingDate && form.startDate < form.closingDate)
         e.startDate = "Must be on or after the deadline.";
      if (form.inviteDeadline) {
         if (form.inviteDeadline < t)
            e.inviteDeadline = "Can't be in the past.";
         else if (form.closingDate && form.inviteDeadline > form.closingDate)
            e.inviteDeadline = "Must be on or before the submission deadline.";
      } else if (picked.length > 0)
         e.inviteDeadline = "Set a response deadline for the invited agencies.";
      return e;
   }

   async function add(e) {
      e.preventDefault();
      const ve = validate();
      setErrors(ve);
      setSaveErr("");
      if (Object.keys(ve).length) return;
      setSaving(true);
      try {
         const { doDonts, ...rest } = form;
         const rref = doc(collection(db, "requirements"));
         const b = writeBatch(db);
         b.set(rref, {
            ...rest,
            title: form.title.trim(),
            location: form.location.trim(),
            description: form.description.trim(),
            openings: Number(form.openings),
            commission: Number(form.commission),
            slotsPerAgency: Number(form.slotsPerAgency),
            companyId: profile.companyId,
            status: "Open",
            agencyIds: picked,
            createdBy: user.email,
            createdAt: serverTimestamp(),
         });
         picked.forEach((id) =>
            b.set(doc(db, "requirements", rref.id, "assignments", id), {
               status: "Invited",
               invitedAt: serverTimestamp(),
               responseDeadline: form.inviteDeadline || "",
               agencyName: vendors.find((v) => v.id === id)?.name || id,
            }),
         );
         b.set(doc(db, "requirements", rref.id, "private", "guidelines"), {
            doDonts: (doDonts || "").trim(),
            updatedAt: serverTimestamp(),
         });
         await b.commit();
         notifyMany(
            picked,
            "New requirement invitation",
            `${form.title.trim()}. Respond by ${form.inviteDeadline || "the deadline"}.`,
            `/requirements/${rref.id}`,
         );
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
         setErrors({});
         setShow(false);
         setPicked([]);
         reload();
      } catch (err) {
         setSaveErr(
            "Couldn't create the requirement: " +
               err.message.replace("Firebase: ", ""),
         );
      }
      setSaving(false);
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
               <form onSubmit={add} noValidate className="space-y-4">
                  <div className="grid gap-3 md:grid-cols-4">
                     <div className="md:col-span-2">
                        <Field label="Title" error={errors.title}>
                           <input
                              className={ic(errors.title)}
                              placeholder="e.g. Senior Electrician"
                              value={form.title}
                              onChange={set("title")}
                           />
                        </Field>
                     </div>
                     <Field label="Category">
                        <select
                           className={inputCls}
                           value={form.category}
                           onChange={set("category")}
                        >
                           {CATEGORIES.map((c) => (
                              <option key={c}>{c}</option>
                           ))}
                        </select>
                     </Field>
                     <Field label="Location" error={errors.location}>
                        <input
                           className={ic(errors.location)}
                           value={form.location}
                           onChange={set("location")}
                        />
                     </Field>
                  </div>

                  <Field
                     label="Full job description"
                     error={errors.description}
                  >
                     <textarea
                        className={ic(errors.description)}
                        rows={5}
                        placeholder="Responsibilities, skills, experience, salary range..."
                        value={form.description}
                        onChange={set("description")}
                     />
                  </Field>

                  <div className="grid gap-3 md:grid-cols-5">
                     <Field label="No. of positions" error={errors.openings}>
                        <input
                           className={ic(errors.openings)}
                           type="number"
                           min="1"
                           value={form.openings}
                           onChange={set("openings")}
                        />
                     </Field>
                     <Field
                        label="Slots per agency"
                        error={errors.slotsPerAgency}
                     >
                        <input
                           className={ic(errors.slotsPerAgency)}
                           type="number"
                           min="1"
                           value={form.slotsPerAgency}
                           onChange={set("slotsPerAgency")}
                        />
                     </Field>
                     <Field label="Commission (%)" error={errors.commission}>
                        <input
                           className={ic(errors.commission)}
                           type="number"
                           min="0"
                           max="100"
                           step="0.1"
                           value={form.commission}
                           onChange={set("commission")}
                        />
                     </Field>
                     <Field
                        label="Submission deadline"
                        error={errors.closingDate}
                     >
                        <input
                           className={ic(errors.closingDate)}
                           type="date"
                           min={todayStr()}
                           value={form.closingDate}
                           onChange={set("closingDate")}
                        />
                     </Field>
                     <Field
                        label="Expected start date"
                        error={errors.startDate}
                     >
                        <input
                           className={ic(errors.startDate)}
                           type="date"
                           min={form.closingDate || todayStr()}
                           value={form.startDate}
                           onChange={set("startDate")}
                        />
                     </Field>
                  </div>

                  <div className="grid gap-3 md:grid-cols-4">
                     <Field
                        label="Agency response deadline"
                        error={errors.inviteDeadline}
                     >
                        <input
                           className={ic(errors.inviteDeadline)}
                           type="date"
                           min={todayStr()}
                           value={form.inviteDeadline}
                           onChange={set("inviteDeadline")}
                        />
                     </Field>
                     <div className="md:col-span-3">
                        <Field label="Do's and don'ts for submission (agencies see this only after accepting)">
                           <textarea
                              className={inputCls}
                              rows={3}
                              value={form.doDonts}
                              onChange={set("doDonts")}
                           />
                        </Field>
                     </div>
                  </div>

                  <div className="max-w-sm">
                     <Field label="Assign to agencies">
                        <AgencyPicker
                           agencies={vendors}
                           value={picked}
                           onChange={setPicked}
                        />
                     </Field>
                  </div>

                  {Object.keys(errors).length > 0 && (
                     <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
                        Please fix the highlighted fields.
                     </p>
                  )}
                  {saveErr && (
                     <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
                        {saveErr}
                     </p>
                  )}
                  <button className={btnPrimary} disabled={saving}>
                     {saving ? "Creating..." : "Create requirement"}
                  </button>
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
