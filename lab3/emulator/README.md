# Емулятор датчиків

Емулює 3 датчики: температура (C), вологість (%), освітленість (lux). Кожен датчик шле вимірювання своїм `POST` запитом зі своєю частотою.

## Налаштування

- `sensors.json` - список датчиків: id, тип, одиниця, частота `interval_ms` (20-100 мс), координати, базове значення і розкид
- `TARGET_URL` - адреса приймача
- `API_KEY` - ключ доступу, йде в заголовку `x-api-key`
- `DURATION_SEC` - скільки секунд працювати (0 - поки не зупиниш Ctrl+C)
- `ANOMALY_RATE` - частка навмисно аномальних значень (за замовчуванням 0.02)

Кожні 5 секунд в лог пишеться скільки повідомлень надіслано і скільки помилок.

## Перевірка на локальному приймачі

```
node local-receiver.js
TARGET_URL=http://localhost:8080/measurements API_KEY=local-key DURATION_SEC=20 node emulator.js
```

## Запуск в докері

```
docker build -t sensor-emulator .
docker run --rm --env-file .env sensor-emulator
```

## Запуск без докера

```
TARGET_URL=... API_KEY=... DURATION_SEC=300 node emulator.js
```
