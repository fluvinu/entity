import { SignJWT, jwtVerify } from "jose";
import { env } from "./env";

const COOKIE_NAME = "uea_session";
const EXPIRY = "7d";

function getSecret() {
  return new TextEncoder().encode(env.sessionSecret);
}

export interface SessionPayload {
  userId: number;
  tenantId: number;
}

export async function signToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(EXPIRY)
    .sign(getSecret());
}

export async function verifyToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.userId !== "number" || typeof payload.tenantId !== "number") {
      return null;
    }
    return { userId: payload.userId, tenantId: payload.tenantId };
  } catch {
    return null;
  }
}

export function makeSessionCookie(token: string): string {
  const maxAge = 60 * 60 * 24 * 7; // 7 days in seconds
  return `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

export function clearSessionCookie(): string {
  return `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
}

export function getTokenFromRequest(req: Request): string | null {
  const cookieHeader = req.headers.get("cookie");
  if (!cookieHeader) return null;
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=([^;]+)`));
  return match ? match[1] : null;
}
