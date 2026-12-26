// Includes:
// - Quick **"Create / Send Login"** button for the 6 seeded approved agencies when you are ready to grant them portal access.
// - Fixed React `<Fragment key={...}>` warning.
// - Excel Export for Agency Performance.

"use client";
import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import {
   collection,
   query,
   where,
   getDocs,
   getDoc,
   doc,
   setDoc,
   updateDoc,
   serverTimestamp,
} from "firebase/firestore";
import { ref, getDownloadURL } from "firebase/storage";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth, db, storage } from "../../lib/firebase";
import { useUser } from "../../lib/useUser";
import { useData, countBy, pct } from "../../lib/useData";
import { isOverdue, STATUS_GROUPS } from "../../lib/constants";
import { createAgencyLogin } from "../../lib/createLogin";
import { exportAgenciesExcel } from "../../lib/exportExcel";
import AppShell from "../components/AppShell";
import {
   Card,
   Badge,
   FullLoader,
   inputCls,
   btnPrimary,
   btnGhost,
} from "../components/ui";
import { isEmail } from "../../lib/validate";

const viewFile = async (path) =>
   window.open(await getDownloadURL(ref(storage, path)), "_blank");

function Field({ label, value }) {
   return (
      <div>
         <p className="text-xs text-slate-500">{label}</p>
         <p className="text-sm font-medium">{value || "-"}</p>
      </div>
   );
}

function AgencyDetail({
   a,
   aa = [],
   vc = [],
   reqs = [],
   review = false,
   onCreateLogin,
}) {
   const spocs = a.spocs || (a.spoc ? [a.spoc] : []);

   return (
      <div className="space-y-5 bg-slate-50 px-5 py-4">
         <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
            <Field label="License no." value={a.licenseNo} />
            <Field label="License expiry" value={a.licenseExpiry} />
            <Field label="Agreement date" value={a.agreementDate} />
            <Field label="Agreement expiry" value={a.agreementExpiry} />
            <div>
               <p className="text-xs text-slate-500">Login email</p>
               {a.loginEmail ? (
                  <p className="text-sm font-medium">{a.loginEmail}</p>
               ) : (
                  !review &&
                  onCreateLogin && (
                     <button
                        type="button"
                        onClick={() => onCreateLogin(a)}
                        className="mt-0.5 text-xs font-medium text-indigo-600 hover:underline"
                     >
                        + Create & send login
                     </button>
                  )
               )}
            </div>
         </div>
         <Field label="Address" value={a.address} />

         <div>
            <h3 className="mb-2 text-sm font-semibold">SPOC details</h3>
            <div className="grid gap-3 md:grid-cols-3">
               {spocs.map((s, i) => (
                  <div
                     key={i}
                     className="rounded-lg border border-slate-200 bg-white p-3 text-sm"
                  >
                     <p className="text-xs text-slate-400">
                        {["Primary", "Secondary", "Escalation"][i] || "SPOC"}
                     </p>
                     <p className="font-medium">{s.name}</p>
                     <p className="text-slate-500">{s.designation}</p>
                     <p>{s.email}</p>
                     <p>{s.phone}</p>
                  </div>
               ))}
               {spocs.length === 0 && (
                  <p className="text-sm text-slate-500">No SPOC details.</p>
               )}
            </div>
         </div>

         <div>
            <h3 className="mb-2 text-sm font-semibold">
               License and related documents
            </h3>
            <ul className="space-y-1 text-sm">
               {(a.docs || []).map((d, i) => (
                  <li key={i}>
                     {d.label}:{" "}
                     <button
                        className="text-indigo-600 hover:underline"
                        onClick={() => viewFile(d.path)}
                     >
                        {d.fileName}
                     </button>
                  </li>
               ))}
               {(a.docs || []).length === 0 && (
                  <li className="text-slate-500">No documents on file.</li>
               )}
            </ul>
         </div>

         {!review && (
            <div className="grid gap-6 md:grid-cols-2">
               <div>
                  <h3 className="mb-2 text-sm font-semibold">
                     Requirements (invited / accepted / denied)
                  </h3>
                  <ul className="space-y-2 text-sm">
                     {aa.map((x) => {
                        const r = reqs.find((q) => q.id === x.reqId);
                        return (
                           <li key={x.reqId}>
                              <div className="flex items-center justify-between gap-2">
                                 <Link
                                    href={`/requirements/${x.reqId}`}
                                    className="text-indigo-600 hover:underline"
                                 >
                                    {r?.title || x.reqId}
                                 </Link>
                                 <span className="flex gap-1">
                                    {isOverdue(x) && <Badge>Overdue</Badge>}
                                    <Badge>{x.status}</Badge>
                                 </span>
                              </div>
                              {x.status === "Denied" && x.denyReason && (
                                 <p className="text-xs italic text-slate-500">
                                    Reason: {x.denyReason}
                                 </p>
                              )}
                           </li>
                        );
                     })}
                     {aa.length === 0 && (
                        <li className="text-slate-500">None assigned.</li>
                     )}
                  </ul>
               </div>
               <div>
                  <h3 className="mb-2 text-sm font-semibold">
                     Candidates submitted
                  </h3>
                  <ul className="space-y-1 text-sm">
                     {vc.map((c) => (
                        <li
                           key={c.id}
                           className="flex items-center justify-between"
                        >
                           <span>{c.name}</span>
                           <Badge>{c.status}</Badge>
                        </li>
                     ))}
                     {vc.length === 0 && (
                        <li className="text-slate-500">No submissions yet.</li>
                     )}
                  </ul>
               </div>
            </div>
         )}
      </div>
   );
}

export default function Agencies() {
   const { user, profile, loading } = useUser();
   const { reqs, cands, ready } = useData(profile);
   const [tab, setTab] = useState("list");
   const [agencies, setAgencies] = useState([]);
   const [invites, setInvites] = useState([]);
   const [assigns, setAssigns] = useState([]);
   const [open, setOpen] = useState(null);
   const [openInv, setOpenInv] = useState(null);
   const [form, setForm] = useState({ name: "", email: "" });
   const [agr, setAgr] = useState({ date: "", expiry: "" });
   const [msg, setMsg] = useState("");
   const [busy, setBusy] = useState(false);
   const [apprMsg, setApprMsg] = useState("");
   const [invErr, setInvErr] = useState("");

   async function loadAll() {
      const a = await getDocs(
         query(
            collection(db, "companies"),
            where("type", "in", ["agency", "vendor"]),
         ),
      );
      setAgencies(
         a.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((x, y) => (x.name || "").localeCompare(y.name || "")),
      );
      const i = await getDocs(collection(db, "invites"));
      setInvites(
         i.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort(
               (x, y) =>
                  (y.createdAt?.seconds || 0) - (x.createdAt?.seconds || 0),
            ),
      );
   }

   useEffect(() => {
      if (profile?.role === "staffing") loadAll();
   }, [profile]);

   useEffect(() => {
      if (!ready) return;
      Promise.all(
         reqs.map(async (r) => {
            const s = await getDocs(
               collection(db, "requirements", r.id, "assignments"),
            );
            return s.docs.map((d) => ({
               reqId: r.id,
               agencyId: d.id,
               ...d.data(),
            }));
         }),
      ).then((x) => setAssigns(x.flat()));
   }, [ready, reqs]);

   async function quickCreateLogin(agency) {
      const email = window.prompt(
         `Enter login email for ${agency.name} (a set-password link will be emailed):`,
         agency.loginEmail || "",
      );
      if (!email) return;
      const clean = email.trim().toLowerCase();
      if (!isEmail(clean)) {
         window.alert("Enter a valid email address.");
         return;
      }
      setMsg("");
      try {
         const tempPw = crypto.randomUUID().slice(0, 10) + "Aa1";
         await createAgencyLogin(agency.id, clean, tempPw);
         await updateDoc(doc(db, "companies", agency.id), {
            loginEmail: clean,
         });
         await sendPasswordResetEmail(auth, clean);
         setMsg(
            `Login created for ${agency.name}. A "set your password" email was sent to ${clean}.`,
         );
         loadAll();
      } catch (err) {
         const errText =
            err.code === "auth/email-already-in-use"
               ? `The email ${clean} already has a login.`
               : err.message.replace("Firebase: ", "");
         window.alert("Could not create login: " + errText);
      }
   }

   async function createInvite(e) {
      e.preventDefault();
      setMsg("");
      setInvErr("");
      const name = form.name.trim();
      const email = form.email.trim().toLowerCase();
      if (name.length < 2)
         return setInvErr("Enter the agency name (at least 2 characters).");
      if (!isEmail(email))
         return setInvErr("Enter a valid agency email address.");
      if (invites.some((i) => i.email === email && i.status !== "Rejected"))
         return setInvErr("An invitation for this email already exists.");
      if (agencies.some((a) => (a.loginEmail || "").toLowerCase() === email))
         return setInvErr("An agency with this login email already exists.");
      if (
         agencies.some(
            (a) => a.name.trim().toLowerCase() === name.toLowerCase(),
         )
      )
         return setInvErr("An agency with this name already exists.");
      const token = crypto.randomUUID().replace(/-/g, "");
      try {
         await setDoc(doc(db, "invites", token), {
            agencyName: name,
            email,
            status: "Invited",
            createdBy: user.email,
            createdAt: serverTimestamp(),
         });
         const url = `${window.location.origin}/onboard/${token}`;
         await navigator.clipboard.writeText(url).catch(() => {});
         setMsg(
            `Invite created and link copied. Send it to the agency: ${url}`,
         );
         setForm({ name: "", email: "" });
         loadAll();
      } catch (err) {
         setInvErr(
            "Couldn't create the invite: " +
               err.message.replace("Firebase: ", ""),
         );
      }
   }

   async function copyLink(id) {
      const url = `${window.location.origin}/onboard/${id}`;
      await navigator.clipboard.writeText(url).catch(() => {});
      setMsg(`Link copied: ${url}`);
   }

   async function approve(inv) {
      if (!agr.date || !agr.expiry) {
         setApprMsg("Enter both the agreement date and the agreement expiry.");
         return;
      }
      if (agr.expiry <= agr.date) {
         setApprMsg("Agreement expiry must be after the agreement date.");
         return;
      }

      setBusy(true);
      setApprMsg("");
      setMsg("");

      try {
         const f = inv.form;
         let slug = inv.agencyName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");
         if ((await getDoc(doc(db, "companies", slug))).exists())
            slug += "-" + Math.random().toString(36).slice(2, 6);
         const tempPw = crypto.randomUUID().slice(0, 10) + "Aa1";
         try {
            await createAgencyLogin(slug, inv.email, tempPw);
         } catch (err) {
            if (err.code === "auth/email-already-in-use")
               throw new Error(
                  `The email ${inv.email} already has a login. Use a different email for this agency.`,
               );
            throw err;
         }
         await setDoc(doc(db, "companies", slug), {
            name: inv.agencyName,
            type: "agency",
            status: "approved",
            address: f.address || "",
            licenseNo: f.licenseNo || "",
            licenseExpiry: f.licenseExpiry || "",
            agreementDate: agr.date,
            agreementExpiry: agr.expiry,
            spocs: f.spocs || [],
            docs: f.docs || [],
            loginEmail: inv.email,
            createdAt: serverTimestamp(),
         });
         await updateDoc(doc(db, "invites", inv.id), {
            status: "Approved",
            agencyId: slug,
            approvedAt: serverTimestamp(),
         });
         await sendPasswordResetEmail(auth, inv.email);
         setMsg(
            `${inv.agencyName} approved. A "set your password" email was sent to ${inv.email}.`,
         );
         setOpenInv(null);
         setAgr({ date: "", expiry: "" });
         loadAll();
      } catch (err) {
         console.error("Approve failed:", err);
         setApprMsg((err.message || "Unknown error").replace("Firebase: ", ""));
      }
      setBusy(false);
   }

   async function reject(inv) {
      await updateDoc(doc(db, "invites", inv.id), { status: "Rejected" });
      setOpenInv(null);
      loadAll();
   }

   if (loading || !ready) return <FullLoader />;
   if (profile.role !== "staffing")
      return <p className="p-8">This page is only for staffing users.</p>;

   const tabCls = (t) =>
      `rounded-lg px-4 py-2 text-sm font-medium ${tab === t ? "bg-indigo-600 text-white" : "bg-white text-slate-700 border border-slate-300"}`;

   return (
      <AppShell
         user={user}
         profile={profile}
         title="Agencies"
         subtitle="Manage approved V2 agencies, issue portal logins, and onboard new agencies"
         actions={
            <button
               className={btnGhost}
               onClick={() => exportAgenciesExcel(agencies, assigns, cands)}
            >
               ⬇ Export Excel
            </button>
         }
      >
         <div className="flex flex-wrap gap-2">
            <button className={tabCls("list")} onClick={() => setTab("list")}>
               Agency list ({agencies.length})
            </button>
            <button
               className={tabCls("onboarding")}
               onClick={() => setTab("onboarding")}
            >
               Agency onboarding (
               {invites.filter((i) => i.status === "Submitted").length} to
               review)
            </button>
         </div>

         {msg && (
            <p className="break-all rounded-lg bg-indigo-50 p-3 text-sm text-indigo-800">
               {msg}
            </p>
         )}

         {tab === "list" && (
            <Card className="overflow-x-auto">
               <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                     <tr>
                        <th className="px-5 py-3">Agency</th>
                        <th>Portal Login</th>
                        <th>License no.</th>
                        <th>Agreement</th>
                        <th className="text-center">Invited</th>
                        <th className="text-center">Accepted</th>
                        <th className="text-center">Denied</th>
                        <th className="text-center">Pending</th>
                        <th className="text-center">Submitted</th>
                        <th className="text-center">Paperworks</th>
                        <th className="text-center">Joined</th>
                        <th className="text-center">Join rate</th>
                     </tr>
                  </thead>
                  <tbody>
                     {agencies.map((v) => {
                        const aa = assigns.filter((x) => x.agencyId === v.id);
                        const vc = cands.filter(
                           (c) =>
                              c.sourceType !== "internal" &&
                              c.agencyId === v.id,
                        );
                        const paperworks = vc.filter((c) =>
                           STATUS_GROUPS.paperworks.includes(c.status),
                        ).length;
                        const joined = countBy(vc, "Joined");
                        return (
                           <Fragment key={v.id}>
                              <tr
                                 className="cursor-pointer border-t border-slate-100 hover:bg-slate-50"
                                 onClick={() =>
                                    setOpen(open === v.id ? null : v.id)
                                 }
                              >
                                 <td className="px-5 py-3">
                                    <p className="font-medium">{v.name}</p>
                                    <p className="text-xs text-slate-500">
                                       {v.id}
                                    </p>
                                 </td>
                                 <td onClick={(e) => e.stopPropagation()}>
                                    {v.loginEmail ? (
                                       <span className="text-xs text-emerald-700">
                                          {v.loginEmail}
                                       </span>
                                    ) : (
                                       <button
                                          type="button"
                                          onClick={() => quickCreateLogin(v)}
                                          className="rounded border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                                       >
                                          Create login
                                       </button>
                                    )}
                                 </td>
                                 <td>{v.licenseNo || "-"}</td>
                                 <td>{v.agreementDate || "-"}</td>
                                 <td className="text-center">{aa.length}</td>
                                 <td className="text-center">
                                    {
                                       aa.filter((x) => x.status === "Accepted")
                                          .length
                                    }
                                 </td>
                                 <td className="text-center">
                                    {
                                       aa.filter((x) => x.status === "Denied")
                                          .length
                                    }
                                 </td>
                                 <td className="text-center">
                                    {
                                       aa.filter((x) => x.status === "Invited")
                                          .length
                                    }
                                 </td>
                                 <td className="text-center">{vc.length}</td>
                                 <td className="text-center">{paperworks}</td>
                                 <td className="text-center">{joined}</td>
                                 <td className="text-center">
                                    {pct(joined, vc.length)}
                                 </td>
                              </tr>
                              {open === v.id && (
                                 <tr>
                                    <td colSpan={12} className="p-0">
                                       <AgencyDetail
                                          a={v}
                                          aa={aa}
                                          vc={vc}
                                          reqs={reqs}
                                          onCreateLogin={quickCreateLogin}
                                       />
                                    </td>
                                 </tr>
                              )}
                           </Fragment>
                        );
                     })}
                  </tbody>
               </table>
               {agencies.length === 0 && (
                  <p className="p-8 text-center text-sm text-slate-500">
                     No agencies yet. Run V2 Master Seed in /admin/seed.
                  </p>
               )}
            </Card>
         )}

         {tab === "onboarding" && (
            <>
               <Card className="p-5">
                  <h2 className="mb-3 font-semibold">Invite a new agency</h2>
                  <form
                     onSubmit={createInvite}
                     noValidate
                     className="grid gap-3 md:grid-cols-3"
                  >
                     <input
                        className={inputCls}
                        placeholder="Agency name"
                        required
                        value={form.name}
                        onChange={(e) =>
                           setForm({ ...form, name: e.target.value })
                        }
                     />
                     <input
                        className={inputCls}
                        type="email"
                        placeholder="Agency contact email (becomes their login)"
                        required
                        value={form.email}
                        onChange={(e) =>
                           setForm({ ...form, email: e.target.value })
                        }
                     />
                     <button className={btnPrimary}>Create invite link</button>
                  </form>
                  {invErr && (
                     <p className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
                        {invErr}
                     </p>
                  )}
               </Card>

               <Card className="overflow-x-auto">
                  <table className="w-full text-sm">
                     <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                        <tr>
                           <th className="px-5 py-3">Agency</th>
                           <th>Email</th>
                           <th>Status</th>
                           <th>Invited on</th>
                           <th></th>
                        </tr>
                     </thead>
                     <tbody>
                        {invites.map((inv) => (
                           <Fragment key={inv.id}>
                              <tr className="border-t border-slate-100">
                                 <td className="px-5 py-3 font-medium">
                                    {inv.agencyName}
                                 </td>
                                 <td>{inv.email}</td>
                                 <td>
                                    <Badge>{inv.status}</Badge>
                                 </td>
                                 <td>
                                    {inv.createdAt
                                       ? new Date(
                                            inv.createdAt.seconds * 1000,
                                         ).toLocaleDateString()
                                       : ""}
                                 </td>
                                 <td className="space-x-3 pr-5 text-right">
                                    {inv.status === "Invited" && (
                                       <button
                                          className="text-indigo-600 hover:underline"
                                          onClick={() => copyLink(inv.id)}
                                       >
                                          Copy link
                                       </button>
                                    )}
                                    {inv.status === "Submitted" && (
                                       <button
                                          className="text-indigo-600 hover:underline"
                                          onClick={() =>
                                             setOpenInv(
                                                openInv === inv.id
                                                   ? null
                                                   : inv.id,
                                             )
                                          }
                                       >
                                          {openInv === inv.id
                                             ? "Close"
                                             : "Review"}
                                       </button>
                                    )}
                                 </td>
                              </tr>
                              {openInv === inv.id && inv.form && (
                                 <tr>
                                    <td colSpan={5} className="p-0">
                                       <AgencyDetail
                                          a={{
                                             ...inv.form,
                                             loginEmail: inv.email,
                                          }}
                                          review
                                       />
                                       <div className="flex flex-wrap items-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4">
                                          <div>
                                             <label className="mb-1 block text-xs text-slate-500">
                                                Agreement date
                                             </label>
                                             <input
                                                className={inputCls}
                                                type="date"
                                                value={agr.date}
                                                onChange={(e) =>
                                                   setAgr({
                                                      ...agr,
                                                      date: e.target.value,
                                                   })
                                                }
                                             />
                                          </div>
                                          <div>
                                             <label className="mb-1 block text-xs text-slate-500">
                                                Agreement expiry
                                             </label>
                                             <input
                                                className={inputCls}
                                                type="date"
                                                value={agr.expiry}
                                                onChange={(e) =>
                                                   setAgr({
                                                      ...agr,
                                                      expiry: e.target.value,
                                                   })
                                                }
                                             />
                                          </div>
                                          <button
                                             className={btnPrimary}
                                             disabled={busy}
                                             onClick={() => approve(inv)}
                                          >
                                             {busy
                                                ? "Approving..."
                                                : "Approve and create login"}
                                          </button>
                                          <button
                                             className={btnGhost}
                                             onClick={() => reject(inv)}
                                          >
                                             Reject
                                          </button>
                                          {apprMsg && (
                                             <p className="w-full rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
                                                {apprMsg}
                                             </p>
                                          )}
                                       </div>
                                    </td>
                                 </tr>
                              )}
                           </Fragment>
                        ))}
                     </tbody>
                  </table>
                  {invites.length === 0 && (
                     <p className="p-8 text-center text-sm text-slate-500">
                        No invitations yet.
                     </p>
                  )}
               </Card>
            </>
         )}
      </AppShell>
   );
}
