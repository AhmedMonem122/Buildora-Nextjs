import { Suspense } from "react";
import { VerifyEmailClient } from "@/components/features/auth/auth-forms";
import { FormSkeleton } from "@/components/shared/states";
export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-20"><FormSkeleton /></div>}>
      <VerifyEmailClient />
    </Suspense>
  );
}
