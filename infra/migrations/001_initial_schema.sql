-- HyCube Solar Monitor - Initial Schema
-- Target: PostgreSQL on Amazon RDS

CREATE TABLE IF NOT EXISTS system_info (
    id SERIAL PRIMARY KEY,
    fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    controller TEXT,
    machine TEXT,
    serial TEXT,
    hyweb_version TEXT
);

-- Realtime readings from /get_values/ (polled every 60s)
CREATE TABLE IF NOT EXISTS readings (
    id BIGSERIAL PRIMARY KEY,
    recorded_at TIMESTAMPTZ NOT NULL,
    battery_c REAL,
    battery_p REAL,
    battery_v REAL,
    battery_i REAL,
    grid_p REAL,
    grid_v REAL,
    grid_f REAL,
    home_p REAL,
    inv1_p REAL,
    inv1_v REAL,
    inv1_i REAL,
    solar1_p REAL,
    solar1_v REAL,
    solar1_i REAL,
    solar2_p REAL,
    solar2_v REAL,
    solar2_i REAL,
    solar_total_p REAL
);

CREATE INDEX IF NOT EXISTS idx_readings_recorded_at ON readings (recorded_at);

-- Detailed day readings from /day_val/ (synced once daily)
CREATE TABLE IF NOT EXISTS day_readings (
    id BIGSERIAL PRIMARY KEY,
    recorded_at TIMESTAMPTZ NOT NULL,
    chg1_bat_i REAL,
    chg1_bat_p REAL,
    chg1_bat_v REAL,
    inv1_grd_i REAL,
    inv1_grd_p REAL,
    inv1_grd_v REAL,
    inv1_grd_f REAL,
    inv1_pvmpp1_i REAL,
    inv1_pvmpp1_p REAL,
    inv1_pvmpp1_v REAL,
    inv1_pvmpp2_i REAL,
    inv1_pvmpp2_p REAL,
    inv1_pvmpp2_v REAL,
    inv2_grd_i REAL,
    inv2_grd_p REAL,
    inv2_grd_v REAL,
    inv2_pvmpp1_p REAL,
    inv2_pvmpp2_p REAL,
    mtr1_p REAL,
    mtr2_p REAL
);

CREATE INDEX IF NOT EXISTS idx_day_readings_recorded_at ON day_readings (recorded_at);

-- Partition by month for long-term performance (optional, apply when data grows)
-- CREATE TABLE readings_2026_04 PARTITION OF readings
--     FOR VALUES FROM ('2026-04-01') TO ('2026-05-01');
