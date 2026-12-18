import { readFileSync } from "node:fs";

const TARGET_URL = process.env.TARGET_URL;
const API_KEY = process.env.API_KEY;
const CONFIG_FILE = process.env.SENSORS_FILE ?? new URL("./sensors.json", import.meta.url);
const DURATION_SEC = Number(process.env.DURATION_SEC ?? 0);
const ANOMALY_RATE = Number(process.env.ANOMALY_RATE ?? 0.02);

if (!TARGET_URL || !API_KEY) {
  console.error("TARGET_URL and API_KEY must be set");
  process.exit(1);
}

const sensors = JSON.parse(readFileSync(CONFIG_FILE, "utf8"));
const stats = { sent: 0, errors: 0 };
const timers = [];

for (const sensor of sensors) {
  if (sensor.interval_ms < 20 || sensor.interval_ms > 100) {
    console.error(`${sensor.sensor_id}: interval_ms must be between 20 and 100`);
    process.exit(1);
  }
}

function readValue(sensor) {
  const noise = (Math.random() * 2 - 1) * sensor.spread;
  let value = sensor.base + noise;
  if (Math.random() < ANOMALY_RATE) {
    value = sensor.base + sensor.spread * 20;
  }
  return Math.round(value * 100) / 100;
}

async function send(sensor) {
  const body = {
    sensor_id: sensor.sensor_id,
    sensor_type: sensor.sensor_type,
    value: readValue(sensor),
    unit: sensor.unit,
    location: sensor.location,
    measured_at: new Date().toISOString(),
  };
  try {
    const res = await fetch(TARGET_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": API_KEY },
      body: JSON.stringify(body),
    });
    if (res.status === 202) {
      stats.sent += 1;
    } else {
      stats.errors += 1;
      console.error(`${sensor.sensor_id}: HTTP ${res.status} ${await res.text()}`);
    }
  } catch (err) {
    stats.errors += 1;
    console.error(`${sensor.sensor_id}: ${err.message}`);
  }
}

for (const sensor of sensors) {
  timers.push(setInterval(() => send(sensor), sensor.interval_ms));
  console.log(`started ${sensor.sensor_id} (${sensor.sensor_type}) every ${sensor.interval_ms} ms`);
}

const report = setInterval(() => {
  console.log(`${new Date().toISOString()} sent=${stats.sent} errors=${stats.errors}`);
}, 5000);

function stop() {
  timers.forEach(clearInterval);
  clearInterval(report);
  setTimeout(() => {
    console.log(`finished: sent=${stats.sent} errors=${stats.errors}`);
    process.exit(0);
  }, 1000);
}

process.on("SIGINT", stop);
process.on("SIGTERM", stop);
if (DURATION_SEC > 0) setTimeout(stop, DURATION_SEC * 1000);
