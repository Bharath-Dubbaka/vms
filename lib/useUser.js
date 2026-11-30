"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./firebase";

const ADMIN_EMAIL = "rajesh@axxonhr.com";

export function useUser() {
   const router = useRouter();
   const [state, setState] = useState({
      user: null,
      profile: null,
      loading: true,
   });

   useEffect(() => {
      const unsub = onAuthStateChanged(auth, async (u) => {
         if (!u) {
            router.replace("/login");
            return;
         }
         try {
            await u.reload();
            await u.getIdToken(true); // refresh the token so the rules see email_verified
            const ref = doc(db, "users", u.uid);
            let snap = await getDoc(ref);
            if (!snap.exists()) {
               const isAdmin =
                  u.emailVerified && u.email.toLowerCase() === ADMIN_EMAIL;
               if (!isAdmin) {
                  await signOut(auth);
                  router.replace("/login");
                  return;
               }
               try {
                  await setDoc(ref, {
                     email: u.email,
                     role: "staffing",
                     companyId: "axxon",
                     createdAt: serverTimestamp(),
                  });
               } catch {
                  // the other useUser() on the page may have created it already
               }
               snap = await getDoc(ref);
            }
            setState({ user: u, profile: snap.data(), loading: false });
         } catch (e) {
            console.error("useUser failed:", e);
            await signOut(auth);
            router.replace("/login");
         }
      });
      return () => unsub();
   }, [router]);

   return state;
}
