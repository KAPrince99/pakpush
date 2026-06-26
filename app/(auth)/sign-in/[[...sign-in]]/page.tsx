import { SignIn } from "@clerk/nextjs";
import { APP_ROUTES, AUTH_ROUTES } from "@/features/auth/constants";

export default function SignInPage() {
  return (
    <div className="flex min-h-full flex-1 items-center justify-center px-6 py-16">
      <SignIn
        routing="path"
        path={AUTH_ROUTES.signIn}
        signUpUrl={AUTH_ROUTES.signUp}
        forceRedirectUrl={APP_ROUTES.studio}
        fallbackRedirectUrl={APP_ROUTES.studio}
      />
    </div>
  );
}
