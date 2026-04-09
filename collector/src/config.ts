function env(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const config = {
  hycube: {
    host: env("HYCUBE_HOST"),
    user: env("HYCUBE_USER", "hycube"),
    password: env("HYCUBE_PASSWORD", "hycube"),
  },
  polling: {
    intervalMs: Number(env("POLL_INTERVAL_MS", "60000")),
    dayValHour: Number(env("DAY_VAL_HOUR", "23")),
  },
  sqlite: {
    path: env("SQLITE_PATH", "./data/hycube.db"),
  },
  pg: {
    host: env("PG_HOST"),
    port: Number(env("PG_PORT", "5432")),
    database: env("PG_DATABASE", "hycube"),
    user: env("PG_USER"),
    password: env("PG_PASSWORD"),
    ssl: env("PG_SSL", "true") === "true",
  },
  sync: {
    intervalMs: Number(env("SYNC_INTERVAL_MS", "30000")),
    batchSize: Number(env("SYNC_BATCH_SIZE", "100")),
  },
} as const;
