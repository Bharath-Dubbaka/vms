"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { initials } from "./ui";
import NotificationBell from "./NotificationBell";

const NAV = [
   { href: "/dashboard", label: "Dashboard", icon: "▦" },
   { href: "/requirements", label: "Requirements", icon: "☰" },
   { href: "/analytics", label: "Reports & Funnel", icon: "◔" },
];

export default function AppShell({
   user,
   profile,
   title,
   subtitle,
   actions,
   children,
}) {
   const path = usePathname();
   const router = useRouter();
   const [sidebarOpen, setSidebarOpen] = useState(true);

   const nav =
      profile?.role === "staffing"
         ? [
              ...NAV.slice(0, 2),
              { href: "/clients", label: "Clients", icon: "🏢" },
              { href: "/agencies", label: "Agencies", icon: "👥" },
              ...NAV.slice(2),
           ]
         : NAV;

   async function logout() {
      await signOut(auth);
      router.replace("/login");
   }

   return (
      <div className="min-h-screen md:flex">
         {sidebarOpen && (
            <aside
               aria-label="Sidebar"
               className="hidden w-60 shrink-0 flex-col bg-slate-900 p-4 text-slate-300 md:flex"
            >
               <div className="mb-8 flex items-center justify-between px-2 pt-2">
                  <Link href="/" className="flex items-center gap-2 text-white">
                     <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 font-bold">
                        A
                     </span>
                     <span className="text-lg font-semibold">AXXON VMS</span>
                  </Link>
                  <button
                     type="button"
                     onClick={() => setSidebarOpen(false)}
                     aria-label="Close sidebar"
                     title="Collapse sidebar"
                     className="rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-white"
                  >
                     ◀
                  </button>
               </div>
               <nav className="space-y-1">
                  {nav.map((n) => {
                     const active =
                        path === n.href ||
                        (n.href !== "/dashboard" && path.startsWith(n.href));
                     return (
                        <Link
                           key={n.href}
                           href={n.href}
                           className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${active ? "bg-indigo-600 text-white" : "hover:bg-slate-800"}`}
                        >
                           <span className="w-4 text-center">{n.icon}</span>
                           {n.label}
                        </Link>
                     );
                  })}
               </nav>
               <div className="mt-auto space-y-2 rounded-xl bg-slate-800 p-3">
                  <div className="flex items-center gap-2">
                     <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500 text-xs font-semibold text-white">
                        {initials(user?.email?.split("@")[0])}
                     </span>
                     <p className="truncate text-xs">{user?.email}</p>
                  </div>
                  <button
                     onClick={logout}
                     className="w-full rounded-lg border border-slate-600 py-1.5 text-xs hover:bg-slate-700"
                  >
                     Log out
                  </button>
               </div>
            </aside>
         )}

         <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-4 bg-slate-900 px-4 py-3 text-sm text-white md:hidden">
               <span className="font-semibold">AXXON VMS</span>
               {nav.map((n) => (
                  <Link key={n.href} href={n.href} className="text-slate-300">
                     {n.label}
                  </Link>
               ))}
               <button onClick={logout} className="ml-auto text-slate-300">
                  Log out
               </button>
            </div>

            <main className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
               <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="flex items-start gap-3">
                     {!sidebarOpen && (
                        <button
                           type="button"
                           onClick={() => setSidebarOpen(true)}
                           aria-label="Open sidebar"
                           title="Open sidebar"
                           className="mt-0.5 hidden rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 md:inline-flex"
                        >
                           ☰
                        </button>
                     )}
                     <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                           {title}
                        </h1>
                        {subtitle && (
                           <p className="mt-1 text-sm text-slate-500">
                              {subtitle}
                           </p>
                        )}
                     </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                     {actions}
                     <NotificationBell profile={profile} />
                  </div>
               </div>
               {children}
            </main>
         </div>
      </div>
   );
}
