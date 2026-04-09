import { config } from "./config.js";
import { collectRealtime, collectDayValues } from "./collector.js";
import { syncAll, closePool } from "./sync-worker.js";
import { close as closeDb } from "./local-db.js";
import { getSystemInfo } from "./hycube-client.js";

async function startup(): Promise<void> {
  console.log("[startup] HyCube Collector starting...");
  console.log(`[startup] HyCube host: ${config.hycube.host}`);
  console.log(`[startup] Poll interval: ${config.polling.intervalMs}ms`);
  console.log(`[startup] Sync interval: ${config.sync.intervalMs}ms`);

  try {
    const info = await getSystemInfo();
    console.log(`[startup] Connected to HyCube: ${info["HYCUBE MACHINE"]} (${info["HYCUBE SERIAL"]})`);
  } catch (err) {
    console.warn("[startup] Could not reach HyCube on startup:", (err as Error).message);
    console.warn("[startup] Will keep retrying on each poll cycle...");
  }
}

function scheduleRealtime(): void {
  const poll = async () => {
    await collectRealtime();
  };

  poll();
  setInterval(poll, config.polling.intervalMs);
}

function scheduleSync(): void {
  const sync = async () => {
    await syncAll();
  };

  setTimeout(sync, 5_000);
  setInterval(sync, config.sync.intervalMs);
}

function scheduleDayVal(): void {
  const checkAndCollect = async () => {
    const hour = new Date().getHours();
    if (hour === config.polling.dayValHour) {
      await collectDayValues();
    }
  };

  setInterval(checkAndCollect, 60 * 60 * 1_000);
}

function setupGracefulShutdown(): void {
  const shutdown = async (signal: string) => {
    console.log(`[shutdown] Received ${signal}, flushing and shutting down...`);
    await syncAll();
    closeDb();
    await closePool();
    console.log("[shutdown] Done.");
    process.exit(0);
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

async function main(): Promise<void> {
  await startup();
  setupGracefulShutdown();
  scheduleRealtime();
  scheduleSync();
  scheduleDayVal();
  console.log("[main] Collector running. Press Ctrl+C to stop.");
}

main().catch((err) => {
  console.error("[fatal]", err);
  process.exit(1);
});
