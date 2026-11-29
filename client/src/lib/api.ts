import axios from "axios";

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

export const api = axios.create({
  baseURL: configuredApiUrl || (import.meta.env.DEV ? "http://localhost:3000" : undefined),
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

interface ApiErrorResponse {
  message?: unknown;
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const backendMessage = error.response?.data?.message;
    if (typeof backendMessage === "string" && backendMessage.trim().length > 0) {
      return backendMessage;
    }
    if (error.message.trim().length > 0) {
      return error.message;
    }
  }

  return error instanceof Error && error.message.trim().length > 0
    ? error.message
    : fallback;
}

export function isUnauthorizedError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}
