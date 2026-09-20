// ═══════════════════════════════════════════════════════
// FILE: src/utils/auth.ts
// Password hashing (Bun native bcrypt) + JWT helpers (hono/jwt)
// ═══════════════════════════════════════════════════════

import { sign, verify } from "hono/jwt";
import type { Role } from "../models/user";

const SECRET = process.env.JWT_SECRET || "";
if (!SECRET) {
  console.warn("⚠️  JWT_SECRET is not set — auth routes will fail. Add it to .env");
}

const ALG = "HS256";
const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

export interface TokenPayload {
  sub: string; // user id
  role: Role;
  iat: number;
  exp: number;
  [key: string]: unknown;
}

export async function hashPassword(password: string): Promise<string> {
  return Bun.password.hash(password, { algorithm: "bcrypt", cost: 10 });
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return Bun.password.verify(password, hash);
}

export async function signToken(userId: string, role: Role): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const payload: TokenPayload = {
    sub: userId,
    role,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
  };
  return sign(payload, SECRET, ALG);
}

export async function verifyToken(token: string): Promise<TokenPayload> {
  return (await verify(token, SECRET, ALG)) as unknown as TokenPayload;
}

// ── Input validation (kept dependency-free) ──

export function validateEmail(email: unknown): string | null {
  if (typeof email !== "string") return "Email must be a string";
  const e = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || e.length > 255) return "Invalid email address";
  return null;
}

export function validatePassword(password: unknown): string | null {
  if (typeof password !== "string") return "Password must be a string";
  if (password.length < 6) return "Password must be at least 6 characters";
  if (password.length > 128) return "Password is too long";
  return null;
}

export function validateName(name: unknown): string | null {
  if (typeof name !== "string") return "Name must be a string";
  const n = name.trim();
  if (n.length < 2) return "Name must be at least 2 characters";
  if (n.length > 100) return "Name is too long";
  return null;
}
