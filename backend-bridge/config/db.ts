// ═══════════════════════════════════════════════════
// FILE: src/db.ts
// ═══════════════════════════════════════════════════

import mongoose from "mongoose";

export async function connectDB() {
  try {
    const uri = process.env.MONGO_URI || process.env.MONGO_URL;
    if (!uri) {
      throw new Error("MONGO_URI / MONGO_URL environment variable is not set");
    }
    await mongoose.connect(uri);
    console.log("✅ DB connected");
  } catch (e) {
    console.error("❌ DB connection error:", e);
    throw e; // don't start the server without a database
  }
}
