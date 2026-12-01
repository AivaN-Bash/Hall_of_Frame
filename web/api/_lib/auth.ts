import { createHash, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";

export interface AuthUser {
  username: string;
  role: string;
}

function getJwtKey(): Uint8Array {
  const raw =
    process.env.JWT_SECRET?.trim() ||
    "change-this-to-a-long-random-256-bit-secret-key-for-hall-of-fame";
  return new Uint8Array(createHash("sha256").update(raw, "utf8").digest());
}

export function getJwtExpirySeconds(): number {
  const parsed = Number(process.env.JWT_EXPIRY_SECONDS);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 3600;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = createHash("sha256").update(a, "utf8").digest();
  const bufB = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(bufA, bufB);
}

export function verifyAdminCredentials(username: string, password: string): AuthUser | null {
  const expectedUser = process.env.ADMIN_USERNAME?.trim() || "admin";
  const expectedPass = process.env.ADMIN_PASSWORD?.trim();
  if (!expectedPass) return null;

  if (safeEqual(username.trim(), expectedUser) && safeEqual(password, expectedPass)) {
    return { username: expectedUser, role: "ADMIN" };
  }
  return null;
}

export async function signAdminToken(user: AuthUser): Promise<string> {
  const expiry = getJwtExpirySeconds();
  return new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.username)
    .setIssuedAt()
    .setExpirationTime(`${expiry}s`)
    .sign(getJwtKey());
}

export async function verifyBearerToken(req: Request): Promise<AuthUser | null> {
  const header = req.headers.get("authorization");
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtKey());
    if (!payload.sub) return null;
    return {
      username: payload.sub,
      role: typeof payload.role === "string" ? payload.role : "ADMIN",
    };
  } catch {
    return null;
  }
}
