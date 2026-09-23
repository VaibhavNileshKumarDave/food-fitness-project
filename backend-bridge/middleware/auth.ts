// ═══════════════════════════════════════════════════════
// FILE: src/middleware/auth.ts
// requireAuth / optionalAuth / requireRole(...)
// Attaches a fresh DB-backed user to the context.
// ═══════════════════════════════════════════════════════

import type { Context, Next } from "hono";
import { User, Role } from "../models/user";
import { verifyToken } from "../utils/auth";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

declare module "hono" {
  interface ContextVariableMap {
    authUser: AuthUser;
  }
}

function getBearerToken(c: Context): string | null {
  const header = c.req.header("Authorization") || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return null;
  return token;
}

async function loadUser(userId: string) {
  // _id + isActive gate: deactivated accounts lose access immediately
  return User.findOne({ _id: userId, isActive: true }).lean();
}

/** Hard gate — 401 when missing/invalid token or inactive account. */
export async function requireAuth(c: Context, next: Next) {
  const token = getBearerToken(c);
  if (!token) return c.json({ error: "Authentication required" }, 401);

  let payload;
  try {
    payload = await verifyToken(token);
  } catch {
    return c.json({ error: "Invalid or expired token" }, 401);
  }

  const dbUser = await loadUser(payload.sub);
  if (!dbUser) return c.json({ error: "Account not found or deactivated" }, 401);

  c.set("authUser", {
    id: String(dbUser._id),
    name: dbUser.name,
    email: dbUser.email,
    role: dbUser.role,
  });
  await next();
}

/** Soft gate — attaches user when a valid token is present, else continues anonymous. */
export async function optionalAuth(c: Context, next: Next) {
  const token = getBearerToken(c);
  if (token) {
    try {
      const payload = await verifyToken(token);
      const dbUser = await loadUser(payload.sub);
      if (dbUser) {
        c.set("authUser", {
          id: String(dbUser._id),
          name: dbUser.name,
          email: dbUser.email,
          role: dbUser.role,
        });
      }
    } catch {
      // ignore — stay anonymous
    }
  }
  await next();
}

/** Role gate — must run AFTER requireAuth. */
export function requireRole(...roles: Role[]) {
  return async (c: Context, next: Next) => {
    const user = c.get("authUser");
    if (!user) return c.json({ error: "Authentication required" }, 401);
    if (!roles.includes(user.role)) {
      return c.json({ error: "Forbidden: insufficient permissions" }, 403);
    }
    await next();
  };
}

export const isSupervisorOrAdmin = (u: { role: Role }) =>
  u.role === Role.SUPERVISOR || u.role === Role.ADMINISTRATOR;
