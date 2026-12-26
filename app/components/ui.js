export const STATUS_STYLES = {
   Submission: "bg-slate-100 text-slate-700 ring-slate-200",
   Submitted: "bg-slate-100 text-slate-700 ring-slate-200",
   "Interview requested": "bg-sky-50 text-sky-700 ring-sky-200",
   "Interview scheduled": "bg-amber-50 text-amber-700 ring-amber-200",
   "Interview completed – Salary confirmation pending":
      "bg-yellow-50 text-yellow-800 ring-yellow-300",
   "Interview Rejected": "bg-rose-50 text-rose-700 ring-rose-200",
   "Offer requested": "bg-indigo-50 text-indigo-700 ring-indigo-200",
   "Offer accepted": "bg-violet-50 text-violet-700 ring-violet-200",
   "Offer Declined": "bg-rose-50 text-rose-700 ring-rose-200",
   "Serving Notice Period": "bg-purple-50 text-purple-700 ring-purple-200",
   "Visa Applied": "bg-cyan-50 text-cyan-700 ring-cyan-200",
   "Awaiting Ticket": "bg-teal-50 text-teal-700 ring-teal-200",
   "Travel date": "bg-blue-50 text-blue-700 ring-blue-200",
   "Pickup Allocation": "bg-lime-50 text-lime-800 ring-lime-300",
   Joined: "bg-emerald-50 text-emerald-700 ring-emerald-200",
   "Backout / Dropped": "bg-red-50 text-red-700 ring-red-200",
   WC: "bg-sky-50 text-sky-700 ring-sky-200",
   BC: "bg-orange-50 text-orange-700 ring-orange-200",
   Internal: "bg-indigo-50 text-indigo-700 ring-indigo-200",
   Agency: "bg-slate-100 text-slate-700 ring-slate-200",
   Open: "bg-emerald-50 text-emerald-700 ring-emerald-200",
   Invited: "bg-amber-50 text-amber-700 ring-amber-200",
   Accepted: "bg-emerald-50 text-emerald-700 ring-emerald-200",
   Approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
   Denied: "bg-rose-50 text-rose-700 ring-rose-200",
   Rejected: "bg-rose-50 text-rose-700 ring-rose-200",
   Overdue: "bg-rose-50 text-rose-700 ring-rose-200",
};

export const BAR_COLORS = {
   Submission: "bg-slate-400",
   "Interview requested": "bg-sky-400",
   "Interview scheduled": "bg-amber-500",
   "Interview completed – Salary confirmation pending": "bg-yellow-500",
   "Interview Rejected": "bg-rose-500",
   "Offer requested": "bg-indigo-500",
   "Offer accepted": "bg-violet-500",
   "Offer Declined": "bg-rose-400",
   "Serving Notice Period": "bg-purple-500",
   "Visa Applied": "bg-cyan-500",
   "Awaiting Ticket": "bg-teal-500",
   "Travel date": "bg-blue-500",
   "Pickup Allocation": "bg-lime-500",
   Joined: "bg-emerald-500",
   "Backout / Dropped": "bg-red-600",
};

export function Badge({ children }) {
   return (
      <span
         className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[children] || STATUS_STYLES.Submission}`}
      >
         {children}
      </span>
   );
}

export function Card({ className = "", children }) {
   return (
      <div
         className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}
      >
         {children}
      </div>
   );
}

export function FullLoader() {
   return (
      <div className="flex min-h-screen items-center justify-center">
         <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
   );
}

export const inputCls =
   "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
export const btnPrimary =
   "inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50";
export const btnGhost =
   "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50";

export function initials(name = "") {
   return (
      name
         .split(" ")
         .filter(Boolean)
         .slice(0, 2)
         .map((w) => w[0].toUpperCase())
         .join("") || "?"
   );
}

export function Field({ label, error, children }) {
   return (
      <div>
         {label && (
            <label className="mb-1 block text-xs font-medium text-slate-600">
               {label}
            </label>
         )}
         {children}
         {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
      </div>
   );
}

export const ic = (err) =>
   err ? inputCls.replace("border-slate-300", "border-rose-400") : inputCls;
