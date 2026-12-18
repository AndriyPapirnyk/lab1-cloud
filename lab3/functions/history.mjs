import { getPool, ensureSchema } from "./db.mjs";

function reply(statusCode, body) {
  return { statusCode, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

export async function handler(event) {
  const sensorId = event.pathParameters?.sensor_id;
  const q = event.queryStringParameters ?? {};

  const to = q.to ? new Date(q.to) : new Date();
  const from = q.from ? new Date(q.from) : new Date(to.getTime() - 60 * 60 * 1000);
  const limit = q.limit === undefined ? 100 : Number(q.limit);

  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    return reply(400, { error: "from and to must be ISO 8601 times" });
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 1000) {
    return reply(400, { error: "limit must be an integer between 1 and 1000" });
  }

  await ensureSchema();
  const { rows } = await getPool().query(
    `SELECT sensor_id, sensor_type, value, unit, lat, lon, measured_at, value_normalized, unit_normalized, delta, status
       FROM measurements
      WHERE sensor_id = $1 AND measured_at >= $2 AND measured_at <= $3
      ORDER BY measured_at DESC
      LIMIT $4`,
    [sensorId, from.toISOString(), to.toISOString(), limit],
  );

  return reply(200, {
    sensor_id: sensorId,
    from: from.toISOString(),
    to: to.toISOString(),
    count: rows.length,
    items: rows.map((r) => ({
      sensor_id: r.sensor_id,
      sensor_type: r.sensor_type,
      value: r.value,
      unit: r.unit,
      location: { lat: r.lat, lon: r.lon },
      measured_at: r.measured_at.toISOString(),
      value_normalized: r.value_normalized,
      unit_normalized: r.unit_normalized,
      delta: r.delta,
      status: r.status,
    })),
  });
}
