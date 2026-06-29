import { AuthForm } from "@/components/auth/auth-form";
import { signUp } from "@/lib/auth/actions";

export default function RegisterPage() {
  return <AuthForm mode="register" action={signUp} />;
}
