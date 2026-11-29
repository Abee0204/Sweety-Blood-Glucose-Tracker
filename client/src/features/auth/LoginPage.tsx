import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { getApiErrorMessage } from "../../lib/api";
import { loginSchema } from "./auth.schema";
import type { LoginInput } from "./auth.schema";
import { useAuthStore } from "./auth.store";

export default function LoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  const isLoading = useAuthStore((state) => state.isLoading);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (input: LoginInput) => {
    setServerError(null);
    try {
      await login(input);
      navigate("/", { replace: true });
    } catch (error) {
      setServerError(getApiErrorMessage(error, "Unable to sign in. Please try again."));
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="login-title">
        <div className="brand-mark" aria-hidden="true">S</div>
        <p className="eyebrow">SWEETY · GLUCOSE TRACKER</p>
        <h1 id="login-title">Welcome back</h1>
        <p className="auth-intro">Sign in to continue to your account.</p>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="form-field">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              {...register("email")}
            />
            {errors.email && <p className="field-error" id="login-email-error">{errors.email.message}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "login-password-error" : undefined}
              {...register("password")}
            />
            {errors.password && <p className="field-error" id="login-password-error">{errors.password.message}</p>}
          </div>

          {serverError && <p className="form-error" role="alert">{serverError}</p>}

          <button className="primary-button" type="submit" disabled={isLoading}>
            {isLoading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="auth-switch">
          New to Sweety? <Link to="/signup">Create an account</Link>
        </p>
      </section>
    </main>
  );
}
