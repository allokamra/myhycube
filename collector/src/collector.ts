import { getRealtimeValues, getDayValues } from "./hycube-client.js";
import { saveReading, saveDayReading } from "./local-db.js";

export async function collectRealtime(): Promise<void> {
  const now = new Date().toISOString();
  try {
    const values = await getRealtimeValues();
    saveReading(now, values);
    console.log(
      `[collect] Battery: ${values.Battery_C}% ${values.Battery_P}W | Solar: ${values.solar_total_P}W | Grid: ${values.Grid_P}W | Home: ${values.Home_P}W`,
    );
  } catch (err) {
    console.error("[collect] Failed to read realtime values:", (err as Error).message);
  }
}

export async function collectDayValues(): Promise<void> {
  const today = new Date();
  const from = "00:00:00";
  const toH = today.getHours().toString().padStart(2, "0");
  const toM = today.getMinutes().toString().padStart(2, "0");
  const to = `${toH}:${toM}:00`;

  try {
    const data = await getDayValues(from, to);
    const entries = Object.entries(data);

    const dateStr = today.toISOString().slice(0, 10);
    for (const [time, values] of entries) {
      const recordedAt = new Date(`${dateStr}T${time}`).toISOString();
      saveDayReading(recordedAt, values);
    }

    console.log(`[collect] Stored ${entries.length} day_val entries for ${dateStr}`);
  } catch (err) {
    console.error("[collect] Failed to read day values:", (err as Error).message);
  }
}
