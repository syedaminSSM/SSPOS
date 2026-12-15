import { getApiSession } from "@/lib/api-session";

export async function requireCatalogAdmin() {
  const session = await getApiSession();
  if (!session) {
    return Response.json({ error: "Sign in to manage the catalog." }, { status: 401 });
  }
  if (session.user.appRole !== "admin") {
    return Response.json(
      { error: "Only administrators can manage the catalog." },
      { status: 403 },
    );
  }
  return session;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseName(value: unknown, label: string) {
  if (typeof value !== "string") {
    return { error: `${label} is required.` } as const;
  }
  const name = value.trim().replace(/\s+/g, " ");
  if (name.length < 1 || name.length > 120) {
    return { error: `${label} must be 1 to 120 characters.` } as const;
  }
  return { value: name } as const;
}

export function parseOptionalText(value: unknown, label: string, maxLength: number) {
  if (value === undefined || value === null || value === "") {
    return { value: null } as const;
  }
  if (typeof value !== "string") {
    return { error: `${label} must be text.` } as const;
  }
  const text = value.trim();
  if (text.length > maxLength) {
    return { error: `${label} must be ${maxLength} characters or fewer.` } as const;
  }
  return { value: text || null } as const;
}

export function parseImagePath(value: unknown, label: string) {
  if (value === undefined || value === null || value === "") {
    return { value: null } as const;
  }
  if (
    typeof value !== "string" ||
    !/^\/api\/catalog\/images\/[0-9a-f-]{36}\.(png|jpe?g|webp)$/i.test(value)
  ) {
    return { error: `${label} must be uploaded through the catalog image uploader.` } as const;
  }
  return { value } as const;
}

export function parseProductImagePath(value: unknown, label: string) {
  if (value === undefined || value === null || value === "") {
    return { value: null } as const;
  }
  if (typeof value !== "string" || value.length > 2048) {
    return { error: `${label} must be a valid image path.` } as const;
  }
  if (isCatalogImagePath(value)) return { value } as const;
  try {
    const url = new URL(value);
    if (url.protocol === "https:") return { value } as const;
  } catch {
    return { error: `${label} must be uploaded or use a secure HTTPS URL.` } as const;
  }
  return { error: `${label} must be uploaded or use a secure HTTPS URL.` } as const;
}

export function parseMoneyPaise(value: unknown, label: string) {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    (typeof value === "string" && value.trim() === "")
  ) {
    return { error: `${label} is required.` } as const;
  }
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(amount) || amount < 0 || amount > 100_000_000) {
    return { error: `${label} must be between 0 and 100000000.` } as const;
  }
  return { value: Math.round(amount * 100) } as const;
}

export function isCatalogImagePath(value: string) {
  return /^\/api\/catalog\/images\/[0-9a-f-]{36}\.(png|jpe?g|webp)$/i.test(value);
}
