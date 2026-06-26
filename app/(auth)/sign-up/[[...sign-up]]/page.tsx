import { SignUp } from "@clerk/nextjs";
import { APP_ROUTES, AUTH_ROUTES } from "@/features/auth/constants";

export default function SignUpPage() {
  return (
    <div className="flex min-h-full flex-1 items-center justify-center px-6 py-16">
      <SignUp
        routing="path"
        path={AUTH_ROUTES.signUp}
        signInUrl={AUTH_ROUTES.signIn}
        forceRedirectUrl={APP_ROUTES.studio}
        fallbackRedirectUrl={APP_ROUTES.studio}
      />
    </div>
  );
}
