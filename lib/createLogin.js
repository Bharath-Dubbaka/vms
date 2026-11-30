import { initializeApp, deleteApp } from "firebase/app";
import {
   getAuth,
   createUserWithEmailAndPassword,
   signOut,
} from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

export async function createAgencyLogin(agencyId, email, password) {
   const app2 = initializeApp(
      {
         apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
         authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
         projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
         appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
      },
      "second-" + Date.now(),
   );
   try {
      const auth2 = getAuth(app2);
      const cred = await createUserWithEmailAndPassword(auth2, email, password);
      // written with the ADMIN's session (db belongs to the main app)
      await setDoc(doc(db, "users", cred.user.uid), {
         email,
         role: "agency",
         companyId: agencyId,
         createdAt: serverTimestamp(),
      });
      await signOut(auth2);
   } finally {
      await deleteApp(app2);
   }
}
