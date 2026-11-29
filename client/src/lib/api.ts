import axios from "axios";

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

export const api = axios.create({
  baseURL: configuredApiUrl || (import.meta.env.DEV ? "http://localhost:3000" : undefined),
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

function getUsefulServerMessage(data: unknown): string | null {
  if (typeof data !== "object" || data === null || !("message" in data)) {
    return null;
  }

  const message = data.message;
  if (typeof message !== "string") {
    return null;
  }

  const normalizedMessage = message.trim();
  if (
    normalizedMessage.length === 0 ||
    normalizedMessage.length > 300 ||
    /^(?:internal server error|network error|request failed(?: with status code \d{3})?|something went wrong)$/i.test(normalizedMessage) ||
    /\b(?:axioserror|err_network|econn(?:refused|reset)|enotfound|etimedout|prisma|sql|database|stack trace|node_modules)\b/i.test(normalizedMessage)
  ) {
    return null;
  }

  return normalizedMessage;
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<unknown>(error)) {
    const serverMessage = getUsefulServerMessage(error.response?.data);
    if (serverMessage) {
      return serverMessage;
    }
  }

  return fallback;
}

export function isUnauthorizedError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}
