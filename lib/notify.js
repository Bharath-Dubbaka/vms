import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

export async function notify(toCompanyId, title, body = "", link = "") {
   if (!toCompanyId) return;
   try {
      await addDoc(collection(db, "notifications"), {
         toCompanyId,
         title,
         body,
         link,
         read: false,
         createdAt: serverTimestamp(),
      });
   } catch (e) {
      console.error("notify failed:", e.message); // a failed notification never blocks the main action
   }
}
export const notifyMany = (ids, title, body, link) =>
   Promise.all(ids.map((id) => notify(id, title, body, link)));
