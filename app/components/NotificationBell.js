"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
   collection,
   query,
   where,
   onSnapshot,
   doc,
   updateDoc,
   writeBatch,
} from "firebase/firestore";
import { db } from "../../lib/firebase";

export default function NotificationBell({ profile }) {
   const router = useRouter();
   const [items, setItems] = useState([]);
   const [open, setOpen] = useState(false);
   const cid = profile?.companyId;

   useEffect(() => {
      if (!cid) return;
      const q = query(
         collection(db, "notifications"),
         where("toCompanyId", "==", cid),
      );
      return onSnapshot(
         q,
         (s) => {
            const list = s.docs.map((d) => ({ id: d.id, ...d.data() }));
            list.sort(
               (a, b) =>
                  (b.createdAt?.seconds ?? 9e12) -
                  (a.createdAt?.seconds ?? 9e12),
            );
            setItems(list.slice(0, 30));
         },
         (e) => console.error("notifications:", e.message),
      );
   }, [cid]);

   if (!cid) return null;
   const unread = items.filter((n) => !n.read).length;

   async function openItem(n) {
      setOpen(false);
      if (!n.read)
         await updateDoc(doc(db, "notifications", n.id), { read: true }).catch(
            () => {},
         );
      if (n.link) router.push(n.link);
   }
   async function markAll() {
      const b = writeBatch(db);
      items
         .filter((n) => !n.read)
         .forEach((n) =>
            b.update(doc(db, "notifications", n.id), { read: true }),
         );
      await b.commit().catch(() => {});
   }

   return (
      <div className="relative">
         <button
            onClick={() => setOpen(!open)}
            aria-label="Notifications"
            className="relative rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
         >
            🔔
            {unread > 0 && (
               <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-semibold text-white">
                  {unread > 9 ? "9+" : unread}
               </span>
            )}
         </button>
         {open && (
            <>
               <div
                  className="fixed inset-0 z-10"
                  onClick={() => setOpen(false)}
               />
               <div className="absolute right-0 z-20 mt-2 w-80 max-w-[90vw] rounded-xl border border-slate-200 bg-white shadow-lg">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2">
                     <p className="text-sm font-semibold">Notifications</p>
                     {unread > 0 && (
                        <button
                           className="text-xs text-indigo-600 hover:underline"
                           onClick={markAll}
                        >
                           Mark all read
                        </button>
                     )}
                  </div>
                  <ul className="max-h-96 divide-y divide-slate-100 overflow-auto">
                     {items.map((n) => (
                        <li key={n.id}>
                           <button
                              onClick={() => openItem(n)}
                              className={`block w-full px-4 py-3 text-left hover:bg-slate-50 ${n.read ? "" : "bg-indigo-50/60"}`}
                           >
                              <p className="text-sm font-medium">{n.title}</p>
                              {n.body && (
                                 <p className="text-xs text-slate-600">
                                    {n.body}
                                 </p>
                              )}
                              <p className="mt-1 text-[11px] text-slate-400">
                                 {n.createdAt
                                    ? new Date(
                                         n.createdAt.seconds * 1000,
                                      ).toLocaleString()
                                    : "just now"}
                              </p>
                           </button>
                        </li>
                     ))}
                     {items.length === 0 && (
                        <li className="p-6 text-center text-sm text-slate-500">
                           No notifications yet.
                        </li>
                     )}
                  </ul>
               </div>
            </>
         )}
      </div>
   );
}
