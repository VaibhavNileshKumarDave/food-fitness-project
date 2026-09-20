// ═══════════════════════════════════════════════════════
// Seed demo accounts — one per role.
// Run: bun run seed
// ═══════════════════════════════════════════════════════

import mongoose from "mongoose";
import { User, Role } from "../models/user";
import { hashPassword } from "../utils/auth";

const MONGO = process.env.MONGO_URI || process.env.MONGO_URL;
if (!MONGO) throw new Error("MONGO_URI / MONGO_URL is not set");

const SEEDS = [
  { name: "Administrator", email: "admin@nutrivision.local", password: "Admin@123", role: Role.ADMINISTRATOR },
  { name: "Supervisor", email: "supervisor@nutrivision.local", password: "Supervisor@123", role: Role.SUPERVISOR },
  { name: "Demo User", email: "user@nutrivision.local", password: "User@123", role: Role.USER },
];

await mongoose.connect(MONGO);

for (const s of SEEDS) {
  const existing = await User.findOne({ email: s.email });
  if (existing) {
    existing.name = s.name;
    existing.role = s.role;
    existing.isActive = true;
    existing.passwordHash = await hashPassword(s.password);
    await existing.save();
    console.log(`↻ reset  ${s.role}  ${s.email}`);
  } else {
    await User.create({
      name: s.name,
      email: s.email,
      role: s.role,
      passwordHash: await hashPassword(s.password),
    });
    console.log(`＋ created ${s.role}  ${s.email}`);
  }
}

console.log("\nCredentials (change after first login):");
for (const s of SEEDS) console.log(`  ${s.role}  →  ${s.email} / ${s.password}`);

await mongoose.disconnect();
process.exit(0);
