import { Suspense } from "react";
import { LoginForm } from "@/components/features/auth/auth-forms";
import { FormSkeleton } from "@/components/shared/states";
export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-20"><FormSkeleton /></div>}>
      <LoginForm />
    </Suspense>
  );
}
