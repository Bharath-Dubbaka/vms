"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
   collection,
   doc,
   setDoc,
   writeBatch,
   serverTimestamp,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useUser } from "../../lib/useUser";
import { useData, countBy } from "../../lib/useData";
import {
   COLLAR_TYPES,
   COLLAR_LABELS,
   STATUS_GROUPS,
} from "../../lib/constants";
import { filterRequirements, DEFAULT_FILTERS } from "../../lib/reporting";
import { exportRequirementsExcel } from "../../lib/exportExcel";
import { notifyMany } from "../../lib/notify";
import { todayStr, slugify } from "../../lib/validate";
import AppShell from "../components/AppShell";
import AgencyPicker from "../components/AgencyPicker";
import RecruiterPicker from "../components/RecruiterPicker";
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

export default function Requirements() {
   const { user, profile, loading } = useUser();
   const { reqs, cands, clients, recruiters, agencies, ready, reload } =
      useData(profile);

   const [show, setShow] = useState(false);
   const [filters, setFilters] = useState(DEFAULT_FILTERS);

   // New client inline modal/bar
   const [showNewClient, setShowNewClient] = useState(false);
   const [newClientName, setNewClientName] = useState("");
   const [newClientInternal, setNewClientInternal] = useState(false);
   const [clientSaving, setClientSaving] = useState(false);
   const [clientErr, setClientErr] = useState("");

   const [form, setForm] = useState({
      title: "",
      collarType: COLLAR_TYPES[0],
      clientId: "",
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
   const [pickedAgencies, setPickedAgencies] = useState([]);
   const [pickedRecruiters, setPickedRecruiters] = useState([]);
   const [errors, setErrors] = useState({});
   const [saveErr, setSaveErr] = useState("");
   const [saving, setSaving] = useState(false);
   const [now, setNow] = useState(null);
   const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

   useEffect(() => {
      if (new URLSearchParams(window.location.search).get("new")) setShow(true);
   }, []);

   useEffect(() => {
      setNow(new Date());
   }, []);

   useEffect(() => {
      if (!form.clientId && clients.length > 0) {
         setForm((prev) => ({ ...prev, clientId: clients[0].id }));
      }
   }, [clients, form.clientId]);

   async function createClient(e) {
      e.preventDefault();
      setClientErr("");
      const name = newClientName.trim();
      if (name.length < 2) {
         setClientErr("Enter a client name (at least 2 characters).");
         return;
      }
      const id = slugify(name);
      if (
         clients.some(
            (c) => c.id === id || c.name.toLowerCase() === name.toLowerCase(),
         )
      ) {
         setClientErr("A client with this name already exists.");
         return;
      }
      setClientSaving(true);
      try {
         await setDoc(doc(db, "clients", id), {
            name,
            type: newClientInternal ? "internal" : "client",
            createdBy: user.email,
            createdAt: serverTimestamp(),
         });
         await reload();
         setForm((prev) => ({ ...prev, clientId: id }));
         setNewClientName("");
         setNewClientInternal(false);
         setShowNewClient(false);
      } catch (err) {
         setClientErr(err.message.replace("Firebase: ", ""));
      }
      setClientSaving(false);
   }

   function validate() {
      const e = {};
      const t = todayStr();
      const whole = (v) => Number.isInteger(Number(v)) && Number(v) >= 1;
      if (form.title.trim().length < 3)
         e.title = "Enter a title (at least 3 characters).";
      if (!form.clientId) e.clientId = "Select a client.";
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
      } else if (pickedAgencies.length > 0)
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
         const cl = clients.find((c) => c.id === form.clientId);
         const rref = doc(collection(db, "requirements"));
         const b = writeBatch(db);
         b.set(rref, {
            ...rest,
            title: form.title.trim(),
            clientName: cl?.name || form.clientId,
            location: form.location.trim(),
            description: form.description.trim(),
            openings: Number(form.openings),
            commission: Number(form.commission),
            slotsPerAgency: Number(form.slotsPerAgency),
            companyId: profile.companyId,
            status: "Open",
            agencyIds: pickedAgencies,
            recruiterIds: pickedRecruiters,
            createdBy: user.email,
            createdAt: serverTimestamp(),
         });
         pickedAgencies.forEach((id) =>
            b.set(doc(db, "requirements", rref.id, "assignments", id), {
               status: "Invited",
               invitedAt: serverTimestamp(),
               responseDeadline: form.inviteDeadline || "",
               agencyName: agencies.find((v) => v.id === id)?.name || id,
            }),
         );
         b.set(doc(db, "requirements", rref.id, "private", "guidelines"), {
            doDonts: (doDonts || "").trim(),
            updatedAt: serverTimestamp(),
         });
         await b.commit();
         notifyMany(
            pickedAgencies,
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
         setPickedAgencies([]);
         setPickedRecruiters([]);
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
   const filtered = filterRequirements(reqs, filters, now);

   return (
      <AppShell
         user={user}
         profile={profile}
         title="Requirements"
         subtitle="WC / BC requirements across clients, agencies & internal recruiters"
         actions={
            <div className="flex flex-wrap gap-2">
               <button
                  className={btnGhost}
                  onClick={() =>
                     exportRequirementsExcel(
                        filtered,
                        cands,
                        agencies,
                        recruiters,
                     )
                  }
               >
                  ⬇ Export Excel
               </button>
               {profile.role === "staffing" && (
                  <button className={btnPrimary} onClick={() => setShow(!show)}>
                     {show ? "Cancel" : "+ New requirement"}
                  </button>
               )}
            </div>
         }
      >
         {show && profile.role === "staffing" && (
            <Card className="p-5">
               <form onSubmit={add} noValidate className="space-y-4">
                  <div className="grid gap-3 md:grid-cols-4">
                     <div className="md:col-span-2">
                        <Field label="Requirement Title" error={errors.title}>
                           <input
                              className={ic(errors.title)}
                              placeholder="e.g. Senior Electrical Engineer"
                              value={form.title}
                              onChange={set("title")}
                           />
                        </Field>
                     </div>
                     <Field label="Collar Type">
                        <select
                           className={inputCls}
                           value={form.collarType}
                           onChange={set("collarType")}
                        >
                           {COLLAR_TYPES.map((c) => (
                              <option key={c} value={c}>
                                 {COLLAR_LABELS[c]}
                              </option>
                           ))}
                        </select>
                     </Field>
                     <Field label="Location" error={errors.location}>
                        <input
                           className={ic(errors.location)}
                           placeholder="e.g. Abu Dhabi"
                           value={form.location}
                           onChange={set("location")}
                        />
                     </Field>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                     <Field label="Client / Source" error={errors.clientId}>
                        <div className="flex gap-2">
                           <select
                              className={ic(errors.clientId)}
                              value={form.clientId}
                              onChange={set("clientId")}
                           >
                              {clients.map((cl) => (
                                 <option key={cl.id} value={cl.id}>
                                    {cl.name}
                                 </option>
                              ))}
                           </select>
                           <button
                              type="button"
                              className={btnGhost}
                              onClick={() => setShowNewClient(!showNewClient)}
                           >
                              + Client
                           </button>
                        </div>
                     </Field>

                     {showNewClient && (
                        <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-3">
                           <p className="mb-2 text-xs font-semibold text-indigo-900">
                              Add New Client
                           </p>
                           <div className="flex flex-wrap items-center gap-2">
                              <input
                                 className={`${inputCls} flex-1`}
                                 placeholder="Client name"
                                 value={newClientName}
                                 onChange={(e) =>
                                    setNewClientName(e.target.value)
                                 }
                              />
                              <label className="flex items-center gap-1.5 text-xs">
                                 <input
                                    type="checkbox"
                                    checked={newClientInternal}
                                    onChange={(e) =>
                                       setNewClientInternal(e.target.checked)
                                    }
                                 />
                                 Internal
                              </label>
                              <button
                                 type="button"
                                 className={btnPrimary}
                                 disabled={clientSaving}
                                 onClick={createClient}
                              >
                                 {clientSaving ? "Adding..." : "Save Client"}
                              </button>
                           </div>
                           {clientErr && (
                              <p className="mt-1 text-xs text-rose-600">
                                 {clientErr}
                              </p>
                           )}
                        </div>
                     )}
                  </div>

                  <Field
                     label="Full job description"
                     error={errors.description}
                  >
                     <textarea
                        className={ic(errors.description)}
                        rows={4}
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
                              rows={2}
                              value={form.doDonts}
                              onChange={set("doDonts")}
                           />
                        </Field>
                     </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                     <Field label="Assign to Agencies">
                        <AgencyPicker
                           agencies={agencies}
                           value={pickedAgencies}
                           onChange={setPickedAgencies}
                        />
                     </Field>
                     <Field label="Assign to Internal Recruiters">
                        <RecruiterPicker
                           recruiters={recruiters}
                           value={pickedRecruiters}
                           onChange={setPickedRecruiters}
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

         {/* Filter Bar */}
         <Card className="p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
               <input
                  className={inputCls}
                  placeholder="Search title, client, location..."
                  value={filters.search}
                  onChange={(e) =>
                     setFilters({ ...filters, search: e.target.value })
                  }
               />
               <select
                  className={inputCls}
                  value={filters.collarType}
                  onChange={(e) =>
                     setFilters({ ...filters, collarType: e.target.value })
                  }
               >
                  <option value="all">All Collar (WC & BC)</option>
                  {COLLAR_TYPES.map((c) => (
                     <option key={c} value={c}>
                        {COLLAR_LABELS[c]}
                     </option>
                  ))}
               </select>
               <select
                  className={inputCls}
                  value={filters.clientId}
                  onChange={(e) =>
                     setFilters({ ...filters, clientId: e.target.value })
                  }
               >
                  <option value="all">All Clients</option>
                  {clients.map((cl) => (
                     <option key={cl.id} value={cl.id}>
                        {cl.name}
                     </option>
                  ))}
               </select>
               <select
                  className={inputCls}
                  value={filters.period}
                  onChange={(e) =>
                     setFilters({ ...filters, period: e.target.value })
                  }
               >
                  <option value="all">All Dates</option>
                  <option value="today">Today</option>
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                  <option value="lastMonth">Last Month</option>
                  <option value="custom">Custom Range</option>
               </select>
               {filters.period === "custom" ? (
                  <>
                     <input
                        type="datetime-local"
                        className={inputCls}
                        value={filters.from}
                        onChange={(e) =>
                           setFilters({ ...filters, from: e.target.value })
                        }
                     />
                     <input
                        type="datetime-local"
                        className={inputCls}
                        value={filters.to}
                        onChange={(e) =>
                           setFilters({ ...filters, to: e.target.value })
                        }
                     />
                  </>
               ) : (
                  <button
                     type="button"
                     className={btnGhost}
                     onClick={() => setFilters(DEFAULT_FILTERS)}
                  >
                     Reset filters
                  </button>
               )}
            </div>
         </Card>

         <Card className="overflow-x-auto">
            <table className="w-full text-sm">
               <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                     <th className="px-5 py-3">Requirement</th>
                     <th>Client</th>
                     <th>Collar</th>
                     <th>Location</th>
                     {profile.role === "staffing" && <th>Assigned</th>}
                     <th className="text-center">Openings</th>
                     <th className="text-center">Submitted</th>
                     <th className="text-center">Paperworks</th>
                     <th className="text-center">Joined</th>
                     <th>Closing</th>
                     <th>Status</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-slate-100">
                  {filtered.map((r) => {
                     const rc = cands.filter((c) => c.requirementId === r.id);
                     const collar = r.collarType || r.category || "-";
                     const paperworks = rc.filter((c) =>
                        STATUS_GROUPS.paperworks.includes(c.status),
                     ).length;
                     const agNames = (r.agencyIds || []).map(
                        (id) => agencies.find((v) => v.id === id)?.name || id,
                     );
                     const recNames = (r.recruiterIds || []).map(
                        (id) => recruiters.find((x) => x.id === id)?.name || id,
                     );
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
                           <td>{r.clientName || "-"}</td>
                           <td>
                              <Badge>{collar}</Badge>
                           </td>
                           <td>{r.location || "-"}</td>

                           {profile.role === "staffing" && (
                              <td className="max-w-[220px] text-xs text-slate-600">
                                 {agNames.length > 0 && (
                                    <div>
                                       <span className="font-medium">
                                          Agencies:
                                       </span>{" "}
                                       {agNames.join(", ")}
                                    </div>
                                 )}
                                 {recNames.length > 0 && (
                                    <div>
                                       <span className="font-medium">
                                          Internal:
                                       </span>{" "}
                                       {recNames.join(", ")}
                                    </div>
                                 )}
                                 {agNames.length === 0 &&
                                    recNames.length === 0 &&
                                    "-"}
                              </td>
                           )}
                           <td className="text-center">{r.openings}</td>
                           <td className="text-center">{rc.length}</td>
                           <td className="text-center">{paperworks}</td>
                           <td className="text-center">
                              {countBy(rc, "Joined")}
                           </td>
                           <td className="text-xs text-slate-500">
                              {r.closingDate || "-"}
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
