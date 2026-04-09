// ---- HyCube API response types ----

export interface HycubeSystemInfo {
  "HYCUBE CONTROLLER": string;
  "HYCUBE MACHINE": string;
  "HYCUBE SERIAL": string;
  "HyWeb Version": number;
}

export interface HycubeRealtimeValues {
  Battery_C: number;
  Battery_I: number;
  Battery_P: number;
  Battery_V: number;
  Grid_f: number;
  Grid_P: number;
  Grid_V: number;
  Home_P: number;
  Inv1_I: number;
  Inv1_P: number;
  Inv1_V: number;
  Solar1_P: number;
  Solar1_I: number;
  Solar1_V: number;
  solar2_P: number;
  solar2_I: number;
  solar2_V: number;
  solar_total_P: number;
}

export interface HycubeDayValEntry {
  Chg1_Bat_I: string;
  Chg1_Bat_P: string;
  Chg1_Bat_V: string;
  Inv1_Grd_I: string;
  Inv1_Grd_P: string;
  Inv1_Grd_V: string;
  Inv1_Grd_f: string;
  Inv1_PvMpp1_I: string;
  Inv1_PvMpp1_P: string;
  Inv1_PvMpp1_V: string;
  Inv1_PvMpp2_I: string;
  Inv1_PvMpp2_P: string;
  Inv1_PvMpp2_V: string;
  Inv2_Grd_I: string;
  Inv2_Grd_P: string;
  Inv2_Grd_V: string;
  Inv2_PvMpp1_P: string;
  Inv2_PvMpp2_P: string;
  Mtr1_P: string;
  Mtr2_P: string;
}

export type HycubeDayValResponse = Record<string, HycubeDayValEntry>;

// ---- Database row types ----

export interface ReadingRow {
  id?: number;
  recorded_at: string;
  battery_c: number;
  battery_p: number;
  battery_v: number;
  battery_i: number;
  grid_p: number;
  grid_v: number;
  grid_f: number;
  home_p: number;
  inv1_p: number;
  inv1_v: number;
  inv1_i: number;
  solar1_p: number;
  solar1_v: number;
  solar1_i: number;
  solar2_p: number;
  solar2_v: number;
  solar2_i: number;
  solar_total_p: number;
}

export interface DayReadingRow {
  id?: number;
  recorded_at: string;
  chg1_bat_i: number;
  chg1_bat_p: number;
  chg1_bat_v: number;
  inv1_grd_i: number;
  inv1_grd_p: number;
  inv1_grd_v: number;
  inv1_grd_f: number;
  inv1_pvmpp1_i: number;
  inv1_pvmpp1_p: number;
  inv1_pvmpp1_v: number;
  inv1_pvmpp2_i: number;
  inv1_pvmpp2_p: number;
  inv1_pvmpp2_v: number;
  inv2_grd_i: number;
  inv2_grd_p: number;
  inv2_grd_v: number;
  inv2_pvmpp1_p: number;
  inv2_pvmpp2_p: number;
  mtr1_p: number;
  mtr2_p: number;
}
