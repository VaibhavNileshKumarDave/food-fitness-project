// ============================================================
// dev.ts - run all 3 services with ONE command:  bun run dev
//
//   backend-ml      (Python / Flask)  -> :5001   OCR + scoring
//   backend-bridge  (Bun / Hono)      -> :3000   API + MongoDB
//   NutriVision-ui2 (Vite)            -> :5173   React frontend
//
// Press Ctrl+C to stop everything.
// ============================================================

const ROOT = import.meta.dir;

// pick python interpreter
const PYTHON = Bun.which("python3") ? "python3" : "python";

const services = [
  {
    name: "ML",
    cmd: [PYTHON, "app.py"],
    cwd: "backend-ml",
  },
  {
    name: "BRIDGE",
    cmd: ["bun", "run", "index.ts"],
    cwd: "backend-bridge",
  },
  {
    name: "UI",
    cmd: ["bun", "run", "dev"],
    cwd: "NutriVision-ui2",
  },
];

const children: Bun.Subprocess[] = [];

async function pump(label: string, stream: ReadableStream<Uint8Array> | null) {
  if (!stream) return;
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl);
      buf = buf.slice(nl + 1);
      console.log(`[${label}] ${line}`);
    }
  }
  if (buf) console.log(`[${label}] ${buf}`);
}

console.log("Starting NutriVision (ML + Bridge + UI)...\n");

for (const s of services) {
  const child = Bun.spawn(s.cmd, {
    cwd: `${ROOT}/${s.cwd}`,
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env },
  });
  children.push(child);

  pump(s.name, child.stdout);
  pump(s.name, child.stderr);

  child.exited.then((code: number) => {
    console.log(`[${s.name}] exited with code ${code}`);
  });
}

// Shutdown: kill all children on Ctrl+C / termination
function shutdown(signal: string) {
  console.log(`\nReceived ${signal} - stopping all services...`);
  for (const c of children) {
    try {
      c.kill();
    } catch {
      // already gone
    }
  }
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
