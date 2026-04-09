import pg from "pg";
import type { ReadingRow, DayReadingRow } from "../../shared/types.js";
import { config } from "./config.js";
import {
  getUnsyncedReadingsBatch,
  getUnsyncedDayReadingsBatch,
  markReadingSynced,
  markDayReadingSynced,
  type LocalRow,
} from "./local-db.js";

const pool = new pg.Pool({
  host: config.pg.host,
  port: config.pg.port,
  database: config.pg.database,
  user: config.pg.user,
  password: config.pg.password,
  ssl: config.pg.ssl ? { rejectUnauthorized: false } : false,
  max: 3,
  connectionTimeoutMillis: 10_000,
});

function parseReading(row: LocalRow): ReadingRow {
  const d = JSON.parse(row.data);
  return {
    recorded_at: row.recorded_at,
    battery_c: d.Battery_C ?? 0,
    battery_p: d.Battery_P ?? 0,
    battery_v: d.Battery_V ?? 0,
    battery_i: d.Battery_I ?? 0,
    grid_p: d.Grid_P ?? 0,
    grid_v: d.Grid_V ?? 0,
    grid_f: d.Grid_f ?? 0,
    home_p: d.Home_P ?? 0,
    inv1_p: d.Inv1_P ?? 0,
    inv1_v: d.Inv1_V ?? 0,
    inv1_i: d.Inv1_I ?? 0,
    solar1_p: d.Solar1_P ?? 0,
    solar1_v: d.Solar1_V ?? 0,
    solar1_i: d.Solar1_I ?? 0,
    solar2_p: d.solar2_P ?? 0,
    solar2_v: d.solar2_V ?? 0,
    solar2_i: d.solar2_I ?? 0,
    solar_total_p: d.solar_total_P ?? 0,
  };
}

function parseDayReading(row: LocalRow): DayReadingRow {
  const d = JSON.parse(row.data);
  return {
    recorded_at: row.recorded_at,
    chg1_bat_i: parseFloat(d.Chg1_Bat_I) || 0,
    chg1_bat_p: parseFloat(d.Chg1_Bat_P) || 0,
    chg1_bat_v: parseFloat(d.Chg1_Bat_V) || 0,
    inv1_grd_i: parseFloat(d.Inv1_Grd_I) || 0,
    inv1_grd_p: parseFloat(d.Inv1_Grd_P) || 0,
    inv1_grd_v: parseFloat(d.Inv1_Grd_V) || 0,
    inv1_grd_f: parseFloat(d.Inv1_Grd_f) || 0,
    inv1_pvmpp1_i: parseFloat(d.Inv1_PvMpp1_I) || 0,
    inv1_pvmpp1_p: parseFloat(d.Inv1_PvMpp1_P) || 0,
    inv1_pvmpp1_v: parseFloat(d.Inv1_PvMpp1_V) || 0,
    inv1_pvmpp2_i: parseFloat(d.Inv1_PvMpp2_I) || 0,
    inv1_pvmpp2_p: parseFloat(d.Inv1_PvMpp2_P) || 0,
    inv1_pvmpp2_v: parseFloat(d.Inv1_PvMpp2_V) || 0,
    inv2_grd_i: parseFloat(d.Inv2_Grd_I) || 0,
    inv2_grd_p: parseFloat(d.Inv2_Grd_P) || 0,
    inv2_grd_v: parseFloat(d.Inv2_Grd_V) || 0,
    inv2_pvmpp1_p: parseFloat(d.Inv2_PvMpp1_P) || 0,
    inv2_pvmpp2_p: parseFloat(d.Inv2_PvMpp2_P) || 0,
    mtr1_p: parseFloat(d.Mtr1_P) || 0,
    mtr2_p: parseFloat(d.Mtr2_P) || 0,
  };
}

async function syncReadings(): Promise<number> {
  const rows = getUnsyncedReadingsBatch(config.sync.batchSize);
  if (rows.length === 0) return 0;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    for (const row of rows) {
      const r = parseReading(row);
      await client.query(
        `INSERT INTO readings (
          recorded_at, battery_c, battery_p, battery_v, battery_i,
          grid_p, grid_v, grid_f, home_p,
          inv1_p, inv1_v, inv1_i,
          solar1_p, solar1_v, solar1_i,
          solar2_p, solar2_v, solar2_i,
          solar_total_p
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
        [
          r.recorded_at, r.battery_c, r.battery_p, r.battery_v, r.battery_i,
          r.grid_p, r.grid_v, r.grid_f, r.home_p,
          r.inv1_p, r.inv1_v, r.inv1_i,
          r.solar1_p, r.solar1_v, r.solar1_i,
          r.solar2_p, r.solar2_v, r.solar2_i,
          r.solar_total_p,
        ],
      );
    }

    await client.query("COMMIT");

    for (const row of rows) {
      markReadingSynced(row.id);
    }

    return rows.length;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function syncDayReadings(): Promise<number> {
  const rows = getUnsyncedDayReadingsBatch(config.sync.batchSize);
  if (rows.length === 0) return 0;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    for (const row of rows) {
      const r = parseDayReading(row);
      await client.query(
        `INSERT INTO day_readings (
          recorded_at, chg1_bat_i, chg1_bat_p, chg1_bat_v,
          inv1_grd_i, inv1_grd_p, inv1_grd_v, inv1_grd_f,
          inv1_pvmpp1_i, inv1_pvmpp1_p, inv1_pvmpp1_v,
          inv1_pvmpp2_i, inv1_pvmpp2_p, inv1_pvmpp2_v,
          inv2_grd_i, inv2_grd_p, inv2_grd_v,
          inv2_pvmpp1_p, inv2_pvmpp2_p,
          mtr1_p, mtr2_p
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)`,
        [
          r.recorded_at, r.chg1_bat_i, r.chg1_bat_p, r.chg1_bat_v,
          r.inv1_grd_i, r.inv1_grd_p, r.inv1_grd_v, r.inv1_grd_f,
          r.inv1_pvmpp1_i, r.inv1_pvmpp1_p, r.inv1_pvmpp1_v,
          r.inv1_pvmpp2_i, r.inv1_pvmpp2_p, r.inv1_pvmpp2_v,
          r.inv2_grd_i, r.inv2_grd_p, r.inv2_grd_v,
          r.inv2_pvmpp1_p, r.inv2_pvmpp2_p,
          r.mtr1_p, r.mtr2_p,
        ],
      );
    }

    await client.query("COMMIT");

    for (const row of rows) {
      markDayReadingSynced(row.id);
    }

    return rows.length;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function syncAll(): Promise<void> {
  try {
    const readingsCount = await syncReadings();
    const dayCount = await syncDayReadings();
    if (readingsCount > 0 || dayCount > 0) {
      console.log(
        `[sync] Synced ${readingsCount} readings, ${dayCount} day readings to Postgres`,
      );
    }
  } catch (err) {
    console.error("[sync] Failed to sync to Postgres (will retry):", (err as Error).message);
  }
}

export async function closePool(): Promise<void> {
  await pool.end();
}
