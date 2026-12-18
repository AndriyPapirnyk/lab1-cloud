# Архітектура

```
 емулятор (docker)                     AWS
 ┌──────────────┐   POST /measurements   ┌─────────────────┐
 │ 3 датчики    │ ──────────────────────>│ API Gateway     │
 │ temp / hum / │   x-api-key            │ (HTTP API)      │
 │ light        │                        └───────┬─────────┘
 └──────────────┘                                │
                                                 v
                                        ┌─────────────────┐
                                        │ Lambda          │  перевірка ключа і полів
                                        │ iot-ingest      │  202 + message_id / 400 / 401
                                        └───────┬─────────┘
                                                │ SendMessage
                                                v
                                        ┌─────────────────┐   3 невдалі спроби  ┌──────────────┐
                                        │ SQS             │ ──────────────────> │ SQS DLQ      │
                                        │ iot-measurements│                     │ ...-dlq      │
                                        └───────┬─────────┘                     └──────────────┘
                                                │ event source mapping (batch 10, до 5 паралельно)
                                                v
                                   ┌────────────────────────────┐
                                   │ Lambda iot-processor (VPC) │  правила по sensor_type
                                   └───────────┬────────────────┘
                                               │ INSERT ... ON CONFLICT DO NOTHING
                                               v
                                   ┌────────────────────────────┐
                                   │ RDS PostgreSQL (приватна   │
                                   │ підмережа, без публ. IP)   │
                                   └───────────┬────────────────┘
                                               ^ SELECT
 клієнт ── GET /sensors/{id}/history ──> API Gateway ──> Lambda iot-history (VPC)
```

## Компоненти

| Компонент | Призначення |
|---|---|
| Емулятор | 3 датчики шлють вимірювання кожні 50, 80 і 100 мс. Єдиний компонент що працює як звичайний процес |
| API Gateway (HTTP API) | публічна адреса, маршрутизація `POST /measurements` і `GET /sensors/{id}/history`, обмеження 100 запитів/с |
| Lambda iot-ingest | перевіряє `x-api-key` і поля, кладе повідомлення в чергу. Нічого не обробляє |
| SQS iot-measurements | буфер між прийомом і обробкою |
| SQS iot-measurements-dlq | сюди падають повідомлення які не вдалось обробити 3 рази |
| Lambda iot-processor | бере повідомлення пачками по 10, обробляє і пише в базу |
| RDS PostgreSQL | збереження оброблених вимірювань, приватна підмережа |
| Lambda iot-history | віддає історію датчика за період |

Ролі: `iot-ingest` може тільки `sqs:SendMessage` в одну чергу. `iot-worker` (processor і history) може читати чергу і створювати мережеві інтерфейси у VPC. База пускає порт 5432 тільки від security group функцій.
