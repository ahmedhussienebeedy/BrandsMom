import "server-only";
import {
  createHmac,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME =
  process.env.NODE_ENV === "production"
    ? "__Host-brands-mom-admin"
    : "brands-mom-admin";
const SESSION_TTL_SECONDS = 60 * 60 * 8;

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("AUTH_SECRET must contain at least 32 bytes.");
  }
  return secret;
}

export function getMissingAdminSettings() {
  const missing: string[] = [];

  if (!process.env.DATABASE_URL) missing.push("DATABASE_URL");
  if (!process.env.ADMIN_EMAIL?.trim()) missing.push("ADMIN_EMAIL");
  if (!process.env.ADMIN_PASSWORD_HASH?.trim()) {
    missing.push("ADMIN_PASSWORD_HASH");
  }
  if (
    !process.env.AUTH_SECRET ||
    Buffer.byteLength(process.env.AUTH_SECRET) < 32
  ) {
    missing.push("AUTH_SECRET (32 بايت على الأقل)");
  }

  return missing;
}

export function isAdminConfigured() {
  return getMissingAdminSettings().length === 0;
}

export function verifyAdminCredentials(email: string, password: string) {
  const expectedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const passwordHash = process.env.ADMIN_PASSWORD_HASH;
  if (!expectedEmail || !passwordHash) return false;

  const [algorithm, salt, digest] = passwordHash.split("$");
  if (algorithm !== "scrypt" || !salt || !digest) return false;

  const suppliedEmail = Buffer.from(email.trim().toLowerCase());
  const configuredEmail = Buffer.from(expectedEmail);
  const emailMatches =
    suppliedEmail.length === configuredEmail.length &&
    timingSafeEqual(suppliedEmail, configuredEmail);

  try {
    const expectedDigest = Buffer.from(digest, "base64url");
    const actualDigest = scryptSync(password, salt, expectedDigest.length);
    return (
      emailMatches &&
      expectedDigest.length === actualDigest.length &&
      timingSafeEqual(actualDigest, expectedDigest)
    );
  } catch {
    return false;
  }
}

function createSignature(payload: string) {
  return createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
}

export async function createAdminSession(email: string) {
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({ email, expiresAt: now + SESSION_TTL_SECONDS }),
  ).toString("base64url");
  const value = `${payload}.${createSignature(payload)}`;
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function getAdminSession() {
  const value = (await cookies()).get(COOKIE_NAME)?.value;
  if (!value) return null;

  const [payload, signature, extra] = value.split(".");
  if (!payload || !signature || extra) return null;

  try {
    const actualSignature = Buffer.from(signature, "base64url");
    const expectedSignature = Buffer.from(createSignature(payload), "base64url");
    if (
      actualSignature.length !== expectedSignature.length ||
      !timingSafeEqual(actualSignature, expectedSignature)
    ) {
      return null;
    }

    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { email?: unknown; expiresAt?: unknown };
    if (
      typeof session.email !== "string" ||
      session.email !== process.env.ADMIN_EMAIL?.trim().toLowerCase() ||
      typeof session.expiresAt !== "number" ||
      session.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return { email: session.email };
  } catch {
    return null;
  }
}

export async function destroyAdminSession() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

export function secureOriginMatches(origin: string | null, host: string | null) {
  if (!origin || !host) return false;
  try {
    const parsedOrigin = new URL(origin);
    return (
      parsedOrigin.host === host &&
      (process.env.NODE_ENV !== "production" || parsedOrigin.protocol === "https:")
    );
  } catch {
    return false;
  }
}
