// ═══════════════════════════════════════════════════
// FILE: src/index.ts
// ═══════════════════════════════════════════════════

import { Hono } from "hono";
import { connectDB } from "./config/db";
import productRoutes from "./routes/product";
import dotenv from 'dotenv';

dotenv.config();

const app = new Hono();

// Routes
app.route("/api/product", productRoutes);

// Health check
app.get("/api/health", (c) => c.json({ status: "ok" }));

// Start
connectDB().then(() => {
  console.log("🚀 Server running on http://localhost:3000");
  Bun.serve({ fetch: app.fetch, port: 3000 });
});
