import axios from "axios";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useForm } from "react-hook-form";
import type { FormEvent } from "react";
import { getApiErrorMessage, isUnauthorizedError } from "../../lib/api";
import { useAuthStore } from "../auth/auth.store";
import { createReading } from "./readings.api";
import { readingSchema, readingSlots } from "./reading.schema";
import type { ReadingInput } from "./reading.schema";
import type { ReadingSlot } from "./readings.types";

const slotDetails: Record<ReadingSlot, { label: string; hint: string; icon: string }> = {
  MORNING_FASTING: { label: "Morning fasting", hint: "Before breakfast", icon: "☼" },
  AFTER_BREAKFAST: { label: "After breakfast", hint: "After your first meal", icon: "◒" },
  AFTER_LUNCH: { label: "After lunch", hint: "After your midday meal", icon: "◷" },
  AFTER_DINNER: { label: "After dinner", hint: "After your evening meal", icon: "☾" },
};

function utcToday(): string {
  return new Date().toISOString().slice(0, 10);
}

interface AddReadingModalProps {
  onClose: () => void;
  onCreated: () => void;
}

export default function AddReadingModal({ onClose, onCreated }: AddReadingModalProps) {
  const clearSession = useAuthStore((state) => state.clearSession);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const valueInputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReadingInput>({
    resolver: zodResolver(readingSchema),
    defaultValues: { date: utcToday() },
  });
  const valueRegistration = register("value", { valueAsNumber: true });

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    previousFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    valueInputRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (!submittingRef.current) onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])',
      ));
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      } else if (event.shiftKey && document.activeElement === first && last) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last && first) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus();
    };
  }, []);

  const submit = async (input: ReadingInput) => {
    try {
      await createReading(input);
      onCreated();
    } catch (error: unknown) {
      if (isUnauthorizedError(error)) {
        clearSession();
        onCloseRef.current();
        return;
      }

      if (axios.isAxiosError<{ message?: unknown; errors?: Array<{ message?: unknown }> }>(error)) {
        const status = error.response?.status;
        const response = error.response?.data;
        const validationMessage = response?.errors?.[0]?.message;
        if (status === 400 && typeof validationMessage === "string") {
          setRequestError(validationMessage);
        } else if (status === 409) {
          setRequestError(typeof response?.message === "string"
            ? response.message
            : "A reading already exists for this date and slot.");
        } else if (!error.response) {
          setRequestError("Unable to reach the server. Check your connection and try again.");
        } else {
          setRequestError(getApiErrorMessage(error, "Could not save your reading. Please try again."));
        }
      } else {
        setRequestError(getApiErrorMessage(error, "Could not save your reading. Please try again."));
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (submittingRef.current) {
      event.preventDefault();
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setRequestError(null);
    const onInvalid = () => {
      submittingRef.current = false;
      setSubmitting(false);
    };
    void handleSubmit(submit, onInvalid)(event);
  };

  return createPortal(
    <div
      className="reading-modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !submittingRef.current) onClose();
      }}
    >
      <div
        aria-labelledby="add-reading-title"
        aria-describedby="add-reading-description"
        aria-modal="true"
        className="reading-modal"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <div className="reading-modal-heading">
          <span className="reading-modal-mark" aria-hidden="true">＋</span>
          <div>
            <p className="eyebrow">NEW ENTRY</p>
            <h2 id="add-reading-title">Add Glucose Reading</h2>
            <p id="add-reading-description">Log a reading to keep your glucose history up to date.</p>
          </div>
          <button className="reading-modal-close" type="button" onClick={onClose} disabled={submitting || isSubmitting} aria-label="Close dialog">×</button>
        </div>

        <form className="reading-form" noValidate onSubmit={handleFormSubmit}>
          <div className="reading-form-field">
            <label htmlFor="reading-value">Glucose value</label>
            <div className="reading-value-input">
              <input
                {...valueRegistration}
                aria-describedby={errors.value ? "reading-value-error" : undefined}
                aria-invalid={Boolean(errors.value)}
                id="reading-value"
                inputMode="numeric"
                max={600}
                min={40}
                placeholder="e.g. 110"
                ref={(element) => {
                  valueRegistration.ref(element);
                  valueInputRef.current = element;
                }}
                step={1}
                type="number"
              />
              <span>mg/dL</span>
            </div>
            {errors.value && <p className="reading-field-error" id="reading-value-error">{errors.value.message}</p>}
          </div>

          <div className="reading-form-field">
            <label htmlFor="reading-date">Reading date</label>
            <input
              {...register("date")}
              aria-describedby={errors.date ? "reading-date-error" : undefined}
              aria-invalid={Boolean(errors.date)}
              id="reading-date"
              max={utcToday()}
              type="date"
            />
            {errors.date && <p className="reading-field-error" id="reading-date-error">{errors.date.message}</p>}
          </div>

          <fieldset
            aria-describedby={errors.slot ? "reading-slot-error" : undefined}
            className="reading-slot-fieldset"
          >
            <legend>When was this reading?</legend>
            <div className="reading-slot-options">
              {readingSlots.map((slot) => {
                const details = slotDetails[slot];
                return (
                  <label className="reading-slot-option" key={slot}>
                    <input {...register("slot")} aria-invalid={Boolean(errors.slot)} type="radio" value={slot} />
                    <span className={`reading-slot-card ${slot.toLowerCase()}`}>
                      <span className="reading-slot-icon" aria-hidden="true">{details.icon}</span>
                      <span><strong>{details.label}</strong><small>{details.hint}</small></span>
                      <span className="reading-slot-check" aria-hidden="true">✓</span>
                    </span>
                  </label>
                );
              })}
            </div>
            {errors.slot && <p className="reading-field-error" id="reading-slot-error">{errors.slot.message}</p>}
          </fieldset>

          {requestError && <p className="reading-request-error" role="alert">{requestError}</p>}

          <div className="reading-modal-actions">
            <button className="reading-cancel-button" type="button" onClick={onClose} disabled={submitting || isSubmitting}>Cancel</button>
            <button className="reading-save-button" type="submit" disabled={submitting || isSubmitting}>
              {submitting || isSubmitting ? "Saving…" : "Save Reading"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
