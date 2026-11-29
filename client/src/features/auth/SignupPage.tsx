import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { getApiErrorMessage } from "../../lib/api";
import { signupSchema } from "./auth.schema";
import type { SignupInput } from "./auth.schema";
import { useAuthStore } from "./auth.store";

export default function SignupPage() {
  const navigate = useNavigate();
  const signup = useAuthStore((state) => state.signup);
  const isLoading = useAuthStore((state) => state.isLoading);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupInput>({ resolver: zodResolver(signupSchema) });

  const onSubmit = async (input: SignupInput) => {
    setServerError(null);
    try {
      await signup(input);
      navigate("/", { replace: true });
    } catch (error) {
      setServerError(getApiErrorMessage(error, "Unable to create your account. Please try again."));
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="signup-title">
        <div className="brand-mark" aria-hidden="true">S</div>
        <p className="eyebrow">SWEETY · GLUCOSE TRACKER</p>
        <h1 id="signup-title">Create your account</h1>
        <p className="auth-intro">A simple place to keep track of your readings.</p>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="form-field">
            <label htmlFor="signup-name">Name</label>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "signup-name-error" : undefined}
              {...register("name")}
            />
            {errors.name && <p className="field-error" id="signup-name-error">{errors.name.message}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="signup-email">Email address</label>
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "signup-email-error" : undefined}
              {...register("email")}
            />
            {errors.email && <p className="field-error" id="signup-email-error">{errors.email.message}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="signup-password">Password</label>
            <input
              id="signup-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "signup-password-error" : undefined}
              {...register("password")}
            />
            {errors.password && <p className="field-error" id="signup-password-error">{errors.password.message}</p>}
          </div>

          {serverError && <p className="form-error" role="alert">{serverError}</p>}

          <button className="primary-button" type="submit" disabled={isLoading}>
            {isLoading ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
