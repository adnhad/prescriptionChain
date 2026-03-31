export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status: number, details: unknown = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";

interface RequestOptions extends Omit<RequestInit, "body"> {
  token?: string | null;
  body?: unknown;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  if (options.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new ApiError(payload?.message || "Request failed", response.status, payload?.details);
  }

  return payload as T;
}

export const api = {
  auth: {
    login: (identityId: string, secret: string, role: string) =>
      request<{
        token: string;
        user: Record<string, unknown>;
      }>("/auth/login", {
        method: "POST",
        body: { identityId, secret, role },
      }),
    me: (token: string) => request<Record<string, unknown>>("/auth/me", { token }),
  },
  professionals: {
    list: (token: string) => request<Record<string, unknown>[]>("/professionals", { token }),
    create: (token: string, body: unknown) =>
      request<{
        professional: Record<string, unknown>;
        credentials: Record<string, unknown>;
      }>("/professionals", {
        method: "POST",
        token,
        body,
      }),
    me: (token: string) => request<Record<string, unknown>>("/professionals/me", { token }),
    updateMe: (token: string, body: unknown) =>
      request<Record<string, unknown>>("/professionals/me", {
        method: "PUT",
        token,
        body,
      }),
    updateStatus: (token: string, professionalId: string, status: string, details = "") =>
      request<Record<string, unknown>>(`/professionals/${professionalId}/status`, {
        method: "PATCH",
        token,
        body: { status, details },
      }),
  },
  prescriptions: {
    mine: (token: string) => request<Record<string, unknown>[]>("/prescriptions/mine", { token }),
    create: (token: string, payload: unknown) =>
      request<Record<string, unknown>>("/prescriptions", {
        method: "POST",
        token,
        body: { payload },
      }),
    getById: (token: string, prescriptionId: string) =>
      request<Record<string, unknown>>(`/prescriptions/${prescriptionId}`, { token }),
    dispense: (token: string, prescriptionId: string) =>
      request<Record<string, unknown>>(`/prescriptions/${prescriptionId}/dispense`, {
        method: "POST",
        token,
      }),
  },
  auditLogs: {
    list: (token: string) => request<Record<string, unknown>[]>("/audit-logs", { token }),
  },
};
