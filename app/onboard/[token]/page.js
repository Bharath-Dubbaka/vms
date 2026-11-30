import { Suspense } from "react";
import OnboardClient from "./OnboardClient";

export default function Page({ params }) {
   return (
      <Suspense fallback={<p className="p-8">Loading...</p>}>
         <OnboardClient params={params} />
      </Suspense>
   );
}
