import { getPool, ensureSchema } from "./db.mjs";

const RULES = {
  temperature: { min: -40, max: 60, normalize: (v) => ({ value: Math.round((v * 9 / 5 + 32) * 100) / 100, unit: "F" }) },
  humidity: { min: 0, max: 100, normalize: (v) => ({ value: Math.round(v * 100) / 10000, unit: "fraction" }) },
  light: { min: 0, max: 5000, normalize: (v) => ({ value: Math.round(v / 10.764 * 100) / 100, unit: "fc" }) },
};

async function previousValue(client, sensorId, measuredAt) {
  const { rows } = await client.query(
    "SELECT value FROM measurements WHERE sensor_id = $1 AND measured_at < $2 ORDER BY measured_at DESC LIMIT 1",
    [sensorId, measuredAt],
  );
  return rows.length > 0 ? rows[0].value : null;
}

export async function processMeasurement(client, m) {
  const rule = RULES[m.sensor_type];
  if (!rule) throw new Error(`unknown sensor_type ${m.sensor_type}`);

  const status = m.value < rule.min || m.value > rule.max ? "anomaly" : "ok";
  const normalized = rule.normalize(m.value);
  const prev = await previousValue(client, m.sensor_id, m.measured_at);
  const delta = prev === null ? null : Math.round((m.value - prev) * 100) / 100;

  const result = await client.query(
    `INSERT INTO measurements
       (sensor_id, sensor_type, value, unit, lat, lon, measured_at, value_normalized, unit_normalized, delta, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     ON CONFLICT (sensor_id, measured_at) DO NOTHING`,
    [m.sensor_id, m.sensor_type, m.value, m.unit, m.location.lat, m.location.lon, m.measured_at, normalized.value, normalized.unit, delta, status],
  );
  return { inserted: result.rowCount === 1, status };
}

export async function handler(event) {
  await ensureSchema();
  const client = getPool();
  const failures = [];
  let inserted = 0;
  let duplicates = 0;
  let anomalies = 0;

  for (const record of event.Records) {
    try {
      const m = JSON.parse(record.body);
      const r = await processMeasurement(client, m);
      if (r.inserted) inserted += 1;
      else duplicates += 1;
      if (r.status === "anomaly") anomalies += 1;
    } catch (err) {
      console.error(`failed message ${record.messageId}: ${err.message}`);
      failures.push({ itemIdentifier: record.messageId });
    }
  }

  console.log(JSON.stringify({ batch: event.Records.length, inserted, duplicates, anomalies, failed: failures.length }));
  return { batchItemFailures: failures };
}
