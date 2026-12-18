import pg from "pg";

let pool;
let schemaReady;

export function getPool() {
  if (!pool) {
    pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      max: 1,
      idleTimeoutMillis: 60000,
      connectionTimeoutMillis: 5000,
    });
  }
  return pool;
}

export function ensureSchema() {
  if (!schemaReady) {
    schemaReady = getPool()
      .query(`
        CREATE TABLE IF NOT EXISTS measurements (
          id BIGSERIAL PRIMARY KEY,
          sensor_id TEXT NOT NULL,
          sensor_type TEXT NOT NULL,
          value DOUBLE PRECISION NOT NULL,
          unit TEXT NOT NULL,
          lat DOUBLE PRECISION NOT NULL,
          lon DOUBLE PRECISION NOT NULL,
          measured_at TIMESTAMPTZ NOT NULL,
          value_normalized DOUBLE PRECISION,
          unit_normalized TEXT,
          delta DOUBLE PRECISION,
          status TEXT NOT NULL,
          received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          CONSTRAINT measurements_sensor_time_key UNIQUE (sensor_id, measured_at)
        )
      `)
      .catch((err) => {
        schemaReady = undefined;
        throw err;
      });
  }
  return schemaReady;
}
