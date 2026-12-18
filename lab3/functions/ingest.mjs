import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";

const sqs = new SQSClient({});
const SENSOR_TYPES = ["temperature", "humidity", "light"];

function reply(statusCode, body) {
  return { statusCode, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

export function validate(m) {
  const errors = [];
  if (!m || typeof m !== "object") return ["body must be a JSON object"];
  if (typeof m.sensor_id !== "string" || m.sensor_id.length === 0) errors.push("sensor_id must be a non-empty string");
  if (!SENSOR_TYPES.includes(m.sensor_type)) errors.push(`sensor_type must be one of ${SENSOR_TYPES.join(", ")}`);
  if (typeof m.value !== "number" || !Number.isFinite(m.value)) errors.push("value must be a number");
  if (typeof m.unit !== "string" || m.unit.length === 0) errors.push("unit must be a non-empty string");
  const loc = m.location;
  if (!loc || typeof loc.lat !== "number" || typeof loc.lon !== "number") errors.push("location must have numeric lat and lon");
  else if (loc.lat < -90 || loc.lat > 90 || loc.lon < -180 || loc.lon > 180) errors.push("location is out of range");
  if (typeof m.measured_at !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(m.measured_at) || Number.isNaN(Date.parse(m.measured_at))) {
    errors.push("measured_at must be an ISO 8601 UTC time, e.g. 2026-12-18T10:00:00.000Z");
  }
  return errors;
}

export async function handler(event) {
  const key = event.headers?.["x-api-key"];
  if (!key || key !== process.env.API_KEY) {
    return reply(401, { error: "invalid or missing x-api-key" });
  }

  let message;
  try {
    const raw = event.isBase64Encoded ? Buffer.from(event.body ?? "", "base64").toString() : event.body;
    message = JSON.parse(raw ?? "");
  } catch {
    return reply(400, { error: "body is not valid JSON" });
  }

  const errors = validate(message);
  if (errors.length > 0) {
    return reply(400, { error: "validation failed", details: errors });
  }

  const result = await sqs.send(
    new SendMessageCommand({
      QueueUrl: process.env.QUEUE_URL,
      MessageBody: JSON.stringify(message),
      MessageAttributes: {
        sensor_type: { DataType: "String", StringValue: message.sensor_type },
      },
    }),
  );

  return reply(202, { message_id: result.MessageId });
}
