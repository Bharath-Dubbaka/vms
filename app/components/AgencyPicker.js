"use client";
import { useState } from "react";

export default function AgencyPicker({ agencies, value, onChange }) {
   const [open, setOpen] = useState(false);
   const all = agencies.length > 0 && value.length === agencies.length;
   const toggle = (id) =>
      onChange(
         value.includes(id) ? value.filter((x) => x !== id) : [...value, id],
      );
   const label =
      value.length === 0
         ? "Select agencies"
         : all
           ? "All agencies"
           : `${value.length} selected`;

   return (
      <div className="relative">
         <button
            type="button"
            onClick={() => setOpen(!open)}
            className="flex w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
         >
            <span>{label}</span>
            <span className="text-slate-400">▾</span>
         </button>

         {open && (
            <>
               <div
                  className="fixed inset-0 z-10"
                  onClick={() => setOpen(false)}
               />
               <div className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
                  <label className="flex items-center gap-2 border-b border-slate-100 px-2 py-1.5 text-sm font-medium">
                     <input
                        type="checkbox"
                        checked={all}
                        onChange={() =>
                           onChange(all ? [] : agencies.map((a) => a.id))
                        }
                     />
                     Select all
                  </label>
                  {agencies.map((a) => (
                     <label
                        key={a.id}
                        className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-slate-50"
                     >
                        <input
                           type="checkbox"
                           checked={value.includes(a.id)}
                           onChange={() => toggle(a.id)}
                        />
                        {a.name}
                     </label>
                  ))}
                  {agencies.length === 0 && (
                     <p className="p-2 text-sm text-slate-500">
                        No agencies yet.
                     </p>
                  )}
               </div>
            </>
         )}

         {value.length > 0 && !all && (
            <div className="mt-2 flex flex-wrap gap-1.5">
               {value.map((id) => (
                  <span
                     key={id}
                     className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs text-indigo-700"
                  >
                     {agencies.find((a) => a.id === id)?.name || id}
                  </span>
               ))}
            </div>
         )}
      </div>
   );
}
