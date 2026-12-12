const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
const TOKEN_KEY = "kerjain_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// Bentuk error dari kontrak: { error: { code, message, details } }
export class ApiError extends Error {
  status: number;
  code: string;
  details?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type Options = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
};

export async function api<T = unknown>(
  path: string,
  { method = "GET", body }: Options = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Server belum bisa dihubungi. Cek koneksi internetmu, lalu coba lagi.");
  }

  // 204 = sukses tanpa body
  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const err = data?.error;
    // token kedaluwarsa atau rusak: hapus token, arahkan ke login
    if (res.status === 401 && err?.code === "NOT_AUTHENTICATED") {
      clearToken();
      if (typeof window !== "undefined") window.location.href = "/masuk";
    }
    throw new ApiError(
      res.status,
      err?.code ?? "INTERNAL",
      err?.message ?? "Ada yang tidak beres. Coba lagi sebentar, ya.",
      err?.details
    );
  }

  return data as T;
}