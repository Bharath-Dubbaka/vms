"use client";
import { useEffect, useState, use } from "react";
import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes } from "firebase/storage";
import { db, storage } from "../../../lib/firebase";
import { Card, inputCls, btnPrimary } from "../../components/ui";
import { isEmail, isPhone, fileError, todayStr } from "../../../lib/validate";

const DOC_LABELS = [
   "Trade license",
   "Company registration",
   "Signed agreement",
   "Tax registration",
   "Other",
];
const blank = { name: "", designation: "", email: "", phone: "" };
const SPOC_TITLES = [
   "Primary contact (required)",
   "Secondary contact",
   "Escalation contact",
];

const Shell = ({ children }) => (
   <div className="min-h-screen bg-slate-50 p-4 md:p-10">
      <div className="mx-auto max-w-3xl space-y-5">
         <div className="flex items-center gap-2 text-lg font-semibold">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 font-bold text-white">
               D
            </span>
            Axxon VMS · Agency onboarding
         </div>
         {children}
      </div>
   </div>
);

export default function OnboardClient({ params }) {
   const { token } = use(params);
   const [inv, setInv] = useState(undefined); // undefined = loading, null = not found
   const [f, setF] = useState({
      address: "",
      licenseNo: "",
      licenseExpiry: "",
   });
   const [spocs, setSpocs] = useState([
      { ...blank },
      { ...blank },
      { ...blank },
   ]);
   const [docs, setDocs] = useState([]);
   const [label, setLabel] = useState(DOC_LABELS[0]);
   const [msg, setMsg] = useState("");
   const [busy, setBusy] = useState(false);
   const [errs, setErrs] = useState([]);

   useEffect(() => {
      getDoc(doc(db, "invites", token))
         .then((s) => setInv(s.exists() ? { id: s.id, ...s.data() } : null))
         .catch(() => setInv(null));
   }, [token]);

   const setSpoc = (i, k, v) =>
      setSpocs(spocs.map((s, idx) => (idx === i ? { ...s, [k]: v } : s)));

   async function upload(e) {
      const file = e.target.files[0];
      e.target.value = "";
      const fe = fileError(file);
      if (fe) {
         setMsg(fe);
         return;
      }
      setMsg("Uploading...");
      try {
         const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
         const path = `onboarding/${token}/${Date.now()}_${safe}`;
         await uploadBytes(ref(storage, path), file);
         setDocs([...docs, { label, fileName: file.name, path }]);
         setMsg("Uploaded ✓");
      } catch {
         setMsg("Upload failed. Please try again.");
      }
   }

   function validateForm() {
      const e = [];
      if (f.address.trim().length < 10)
         e.push("Enter the full registered office address.");
      if (!/^[A-Za-z0-9\-\/ ]{4,30}$/.test(f.licenseNo.trim()))
         e.push(
            "License number must be 4 to 30 characters (letters, digits, - or /).",
         );
      if (!f.licenseExpiry) e.push("Enter the license expiry date.");
      else if (f.licenseExpiry <= todayStr())
         e.push("The license has expired. Please provide a valid license.");
      spocs.forEach((s, i) => {
         const any = s.name || s.designation || s.email || s.phone;
         if (i === 0 || any) {
            const who = SPOC_TITLES[i].split(" (")[0];
            if (s.name.trim().length < 2)
               e.push(`${who} contact: enter a name.`);
            if (!isEmail(s.email))
               e.push(`${who} contact: enter a valid email.`);
            if (!isPhone(s.phone))
               e.push(`${who} contact: enter a valid phone number.`);
         }
      });
      if (!docs.some((d) => d.label === "Trade license"))
         e.push('Upload a document labelled "Trade license".');
      return e;
   }

   async function submit(e) {
      e.preventDefault();
      const ve = validateForm();
      setErrs(ve);
      if (ve.length) {
         window.scrollTo({
            top: document.body.scrollHeight,
            behavior: "smooth",
         });
         return;
      }
      setBusy(true);
      try {
         await updateDoc(doc(db, "invites", token), {
            status: "Submitted",
            form: {
               ...f,
               address: f.address.trim(),
               licenseNo: f.licenseNo.trim(),
               spocs: spocs.filter((s) => s.name.trim()),
               docs,
            },
            submittedAt: serverTimestamp(),
         });
         setInv({ ...inv, status: "Submitted" });
      } catch (err) {
         setErrs([
            "Could not submit: " + err.message.replace("Firebase: ", ""),
         ]);
      }
      setBusy(false);
   }

   if (inv === undefined)
      return (
         <Shell>
            <p>Loading...</p>
         </Shell>
      );
   if (inv === null)
      return (
         <Shell>
            <Card className="p-8 text-center">
               This onboarding link is invalid or has expired.
            </Card>
         </Shell>
      );
   if (inv.status === "Submitted")
      return (
         <Shell>
            <Card className="p-8 text-center">
               Thank you. Your details are submitted and under review by Axxon.
               You will receive an email once approved.
            </Card>
         </Shell>
      );
   if (inv.status === "Approved")
      return (
         <Shell>
            <Card className="p-8 text-center">
               You are approved. Check your email for a link to set your
               password, then{" "}
               <a className="text-indigo-600 underline" href="/login">
                  log in
               </a>
               .
            </Card>
         </Shell>
      );
   if (inv.status === "Rejected")
      return (
         <Shell>
            <Card className="p-8 text-center">
               This application was not approved. Please contact Axxon.
            </Card>
         </Shell>
      );

   return (
      <Shell>
         <form onSubmit={submit} noValidate className="space-y-5">
            <Card className="space-y-3 p-6">
               <h1 className="text-xl font-semibold">{inv.agencyName}</h1>
               <p className="text-sm text-slate-500">
                  Please complete your company details. Axxon will review them.
               </p>
               <input
                  className={inputCls}
                  placeholder="Registered office address"
                  required
                  value={f.address}
                  onChange={(e) => setF({ ...f, address: e.target.value })}
               />
               <div className="grid gap-3 md:grid-cols-2">
                  <input
                     className={inputCls}
                     placeholder="License number"
                     required
                     value={f.licenseNo}
                     onChange={(e) => setF({ ...f, licenseNo: e.target.value })}
                  />
                  <div>
                     <label className="mb-1 block text-xs text-slate-500">
                        License expiry
                     </label>
                     <input
                        className={inputCls}
                        type="date"
                        required
                        value={f.licenseExpiry}
                        onChange={(e) =>
                           setF({ ...f, licenseExpiry: e.target.value })
                        }
                     />
                  </div>
               </div>
            </Card>

            {spocs.map((s, i) => (
               <Card key={i} className="space-y-3 p-6">
                  <h2 className="font-semibold">{SPOC_TITLES[i]}</h2>
                  <div className="grid gap-3 md:grid-cols-2">
                     <input
                        className={inputCls}
                        placeholder="Name"
                        required={i === 0}
                        value={s.name}
                        onChange={(e) => setSpoc(i, "name", e.target.value)}
                     />
                     <input
                        className={inputCls}
                        placeholder="Designation"
                        value={s.designation}
                        onChange={(e) =>
                           setSpoc(i, "designation", e.target.value)
                        }
                     />
                     <input
                        className={inputCls}
                        type="email"
                        placeholder="Email"
                        required={i === 0}
                        value={s.email}
                        onChange={(e) => setSpoc(i, "email", e.target.value)}
                     />
                     <input
                        className={inputCls}
                        placeholder="Phone"
                        required={i === 0}
                        value={s.phone}
                        onChange={(e) => setSpoc(i, "phone", e.target.value)}
                     />
                  </div>
               </Card>
            ))}

            <Card className="space-y-3 p-6">
               <h2 className="font-semibold">Documents</h2>
               <div className="flex gap-2">
                  <select
                     className={`${inputCls} max-w-[220px]`}
                     value={label}
                     onChange={(e) => setLabel(e.target.value)}
                  >
                     {DOC_LABELS.map((l) => (
                        <option key={l}>{l}</option>
                     ))}
                  </select>
                  <label className="cursor-pointer rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700">
                     Upload
                     <input
                        type="file"
                        className="hidden"
                        accept=".pdf,.doc,.docx,image/*"
                        onChange={upload}
                     />
                  </label>
               </div>
               <ul className="space-y-1 text-sm">
                  {docs.map((d, i) => (
                     <li key={i}>
                        {d.label}: {d.fileName}
                     </li>
                  ))}
               </ul>
               {msg && <p className="text-sm text-slate-600">{msg}</p>}
            </Card>

            {errs.length > 0 && (
               <div className="rounded-lg bg-rose-50 p-4 text-sm text-rose-800">
                  <p className="mb-1 font-medium">Please fix the following:</p>
                  <ul className="list-disc pl-5">
                     {errs.map((x, i) => (
                        <li key={i}>{x}</li>
                     ))}
                  </ul>
               </div>
            )}
            <button className={`${btnPrimary} w-full`} disabled={busy}>
               {busy ? "Submitting..." : "Submit for approval"}
            </button>
         </form>
      </Shell>
   );
}
