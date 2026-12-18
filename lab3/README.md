# Лабораторна робота 3. IoT дані через serverless

Емулятор датчиків шле вимірювання по HTTP, приймач кладе їх у чергу, функції обробляють чергу і пишуть у базу, окремий запит повертає історію. Постійно запущених серверів нема, все на функціях.

## Публічні адреси

- приймач: `POST https://0gvsijj70b.execute-api.eu-central-1.amazonaws.com/measurements` (потрібен заголовок `x-api-key`)
- історія: `GET https://0gvsijj70b.execute-api.eu-central-1.amazonaws.com/sensors/{sensor_id}/history?from=&to=&limit=`

## Структура

```
emulator/      емулятор датчиків + Dockerfile + локальний приймач для перевірки
functions/     код lambda функцій
  ingest.mjs     приймач: перевірка ключа і полів, відправка в SQS
  processor.mjs  обробка повідомлень з черги, запис у базу
  history.mjs    GET /sensors/{id}/history
  db.mjs         підключення до бази і створення таблиці
terraform/     вся інфраструктура
docs/          ARCHITECTURE, INGEST, PROCESSING, DATA
```

## Розгортання

```
cd functions && npm install
cd ../terraform
cp terraform.tfvars.example terraform.tfvars   # вписати api_key і db_password
terraform init
terraform apply
```

## Запуск емулятора

```
cd emulator
docker build -t sensor-emulator .
docker run --rm -e TARGET_URL=<api_url>/measurements -e API_KEY=<ключ> -e DURATION_SEC=300 sensor-emulator
```

## Видалення

```
cd terraform && terraform destroy
```
