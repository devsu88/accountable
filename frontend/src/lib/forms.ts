import type { UseFormSetError, FieldValues, Path } from "react-hook-form";
import { ApiError } from "../api/client";

/**
 * Shows a server refusal under the field it names. Anything else (or a field this form
 * doesn't have) goes to `fallback`, so no failure is silent.
 */
export function showServerError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: string[],
  fallback: (message: string) => void,
) {
  if (error instanceof ApiError && error.field && fields.includes(error.field)) {
    setError(error.field as Path<T>, { type: "server", message: error.message });
  } else {
    fallback(error instanceof Error ? error.message : "Something went wrong. Please try again.");
  }
}

/** `YYYY-MM-DDTHH:mm:ss` from the server to the `YYYY-MM-DDTHH:mm` a date-time input wants. */
export const toInputDateTime = (iso: string) => iso.slice(0, 16);

/** Empty text becomes null, so an optional field can be cleared. */
export const textOrNull = (value: string) => (value.trim() === "" ? null : value.trim());
