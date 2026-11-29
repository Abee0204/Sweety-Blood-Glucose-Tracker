import axios from "axios";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { getApiErrorMessage, isUnauthorizedError } from "../../lib/api";
import AppSidebar from "../../components/AppSidebar";
import { useAuthStore } from "../auth/auth.store";
import { changePassword, updateCurrentUser } from "../auth/auth.api";
import {
  changePasswordFormSchema,
  updateProfileSchema,
} from "../auth/auth.schema";
import type {
  ChangePasswordFormInput,
  UpdateProfileInput,
} from "../auth/auth.schema";
import type { AuthUser } from "../auth/auth.api";

function formatCreatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
}

function inlineMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ errors?: Array<{ message?: unknown }> }>(error)) {
    const backendValidationMessage = error.response?.data?.errors?.[0]?.message;
    if (typeof backendValidationMessage === "string") return backendValidationMessage;
  }
  return getApiErrorMessage(error, fallback);
}

function PasswordField({
  id,
  label,
  error,
  registration,
  autoComplete,
  visible,
  onToggle,
}: {
  id: string;
  label: string;
  error?: string;
  registration: ReturnType<ReturnType<typeof useForm<ChangePasswordFormInput>>["register"]>;
  autoComplete: "current-password" | "new-password";
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="settings-field">
      <label htmlFor={id}>{label}</label>
      <div className="settings-password-input">
        <input
          {...registration}
          aria-describedby={error ? `${id}-error` : undefined}
          aria-invalid={Boolean(error)}
          autoComplete={autoComplete}
          id={id}
          type={visible ? "text" : "password"}
        />
        <button className="password-visibility-button" type="button" onClick={onToggle} aria-pressed={visible} aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}>
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {error && <p className="settings-field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

export default function SettingsPage() {
  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const clearSession = useAuthStore((state) => state.clearSession);
  const [profileSaving, setProfileSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [visiblePasswords, setVisiblePasswords] = useState({ current: false, next: false, confirm: false });

  const clearProfileFeedback = () => {
    if (profileSaving) return;
    setProfileError(null);
    setProfileSuccess(null);
  };

  const clearPasswordFeedback = () => {
    if (passwordSaving) return;
    setPasswordError(null);
    setPasswordSuccess(null);
  };

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    formState: { errors: profileFieldErrors },
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { name: user?.name ?? "", email: user?.email ?? "" },
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    formState: { errors: passwordFieldErrors },
  } = useForm<ChangePasswordFormInput>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const saveProfile = async (input: UpdateProfileInput) => {
    setProfileSaving(true);
    setProfileError(null);
    setProfileSuccess(null);
    try {
      const updatedUser: AuthUser = await updateCurrentUser(input);
      updateUser(updatedUser);
      resetProfile({ name: updatedUser.name, email: updatedUser.email });
      setProfileSuccess("Your profile has been updated.");
    } catch (error: unknown) {
      if (isUnauthorizedError(error)) {
        clearSession();
        return;
      }
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        setProfileError("An account with this email already exists.");
      } else {
        setProfileError(inlineMessage(error, "Could not save your profile. Please try again."));
      }
    } finally {
      setProfileSaving(false);
    }
  };

  const savePassword = async (form: ChangePasswordFormInput) => {
    setPasswordSaving(true);
    setPasswordError(null);
    setPasswordSuccess(null);
    try {
      await changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      resetPassword({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPasswordSuccess("Your password has been changed.");
    } catch (error: unknown) {
      if (isUnauthorizedError(error)) {
        clearSession();
        return;
      }
      setPasswordError(inlineMessage(error, "Could not change your password. Please try again."));
    } finally {
      setPasswordSaving(false);
    }
  };

  const displayName = user?.name || "Sweety member";

  return (
    <div className="dashboard-viewport">
      <div className="dashboard-layout">
        <AppSidebar activePage="settings" />

        <main className="dashboard-main settings-main">
          <header className="dashboard-header settings-header">
            <div>
              <p className="dashboard-date">ACCOUNT PREFERENCES</p>
              <h1>Settings</h1>
              <p className="dashboard-subtitle">Manage your profile and account security.</p>
            </div>
            <div className="settings-header-user" aria-label={`Signed in as ${displayName}`}>
              <span className="user-avatar large" aria-hidden="true">{initials(displayName)}</span>
              <span><strong>{displayName}</strong><small>{user?.email}</small></span>
            </div>
          </header>

          <div className="settings-content">
            <section className="dashboard-panel settings-card" aria-labelledby="profile-settings-title">
              <div className="settings-card-heading">
                <span className="settings-card-icon profile-card-icon" aria-hidden="true">◎</span>
                <div><p className="eyebrow">PERSONAL DETAILS</p><h2 id="profile-settings-title">Profile information</h2><p>Update the name and email associated with your account.</p></div>
              </div>
              <form className="settings-form" noValidate onChange={clearProfileFeedback} onSubmit={handleProfileSubmit(saveProfile)}>
                <div className="settings-field-grid">
                  <div className="settings-field">
                    <label htmlFor="profile-name">Full name</label>
                    <input {...registerProfile("name")} aria-describedby={profileFieldErrors.name ? "profile-name-error" : undefined} aria-invalid={Boolean(profileFieldErrors.name)} id="profile-name" autoComplete="name" />
                    {profileFieldErrors.name && <p className="settings-field-error" id="profile-name-error">{profileFieldErrors.name.message}</p>}
                  </div>
                  <div className="settings-field">
                    <label htmlFor="profile-email">Email address</label>
                    <input {...registerProfile("email")} aria-describedby={profileFieldErrors.email ? "profile-email-error" : undefined} aria-invalid={Boolean(profileFieldErrors.email)} id="profile-email" autoComplete="email" type="email" />
                    {profileFieldErrors.email && <p className="settings-field-error" id="profile-email-error">{profileFieldErrors.email.message}</p>}
                  </div>
                </div>
                <div className="settings-account-date"><span>Account created</span><strong>{user?.createdAt ? formatCreatedAt(user.createdAt) : "—"}</strong></div>
                {profileError && <p className="settings-form-error" role="alert">{profileError}</p>}
                {profileSuccess && <p className="settings-form-success" role="status">{profileSuccess}</p>}
                <div className="settings-form-actions"><button className="settings-primary-button" type="submit" disabled={profileSaving}>{profileSaving ? "Saving…" : "Save profile"}</button></div>
              </form>
            </section>

            <section className="dashboard-panel settings-card" aria-labelledby="password-settings-title">
              <div className="settings-card-heading">
                <span className="settings-card-icon security-card-icon" aria-hidden="true">⌑</span>
                <div><p className="eyebrow">ACCOUNT SECURITY</p><h2 id="password-settings-title">Change password</h2><p>Choose a strong password you do not use elsewhere.</p></div>
              </div>
              <form className="settings-form" noValidate onChange={clearPasswordFeedback} onSubmit={handlePasswordSubmit(savePassword)}>
                <PasswordField
                  id="current-password"
                  label="Current password"
                  error={passwordFieldErrors.currentPassword?.message}
                  registration={registerPassword("currentPassword")}
                  autoComplete="current-password"
                  visible={visiblePasswords.current}
                  onToggle={() => setVisiblePasswords((state) => ({ ...state, current: !state.current }))}
                />
                <div className="settings-field-grid">
                  <PasswordField
                    id="new-password"
                    label="New password"
                    error={passwordFieldErrors.newPassword?.message}
                    registration={registerPassword("newPassword")}
                    autoComplete="new-password"
                    visible={visiblePasswords.next}
                    onToggle={() => setVisiblePasswords((state) => ({ ...state, next: !state.next }))}
                  />
                  <PasswordField
                    id="confirm-password"
                    label="Confirm new password"
                    error={passwordFieldErrors.confirmPassword?.message}
                    registration={registerPassword("confirmPassword")}
                    autoComplete="new-password"
                    visible={visiblePasswords.confirm}
                    onToggle={() => setVisiblePasswords((state) => ({ ...state, confirm: !state.confirm }))}
                  />
                </div>
                <p className="settings-password-hint">Use at least 8 characters. New passwords must fit bcrypt’s 72-byte limit.</p>
                {passwordError && <p className="settings-form-error" role="alert">{passwordError}</p>}
                {passwordSuccess && <p className="settings-form-success" role="status">{passwordSuccess}</p>}
                <div className="settings-form-actions"><button className="settings-primary-button" type="submit" disabled={passwordSaving}>{passwordSaving ? "Updating…" : "Update password"}</button></div>
              </form>
            </section>
          </div>
          <footer className="dashboard-footer">Sweety · Your account, thoughtfully managed.</footer>
        </main>
      </div>
    </div>
  );
}
