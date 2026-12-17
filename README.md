# Blog API

Лабораторні роботи з хмарних технологій.

Простий REST API для блогу: автори і пости. Node.js (Express), база PostgreSQL, робота з базою через Prisma. Застосунок запакований у Docker і розгорнутий в AWS.

## Публічна адреса

http://blog-alb-143003918.eu-central-1.elb.amazonaws.com

## Ендпоінти

- `GET /health` - перевірка, що сервер живий
- `POST /authors` - створити автора, тіло `{"name": "..."}`
- `GET /authors/:id` - автор і кількість його постів
- `GET /posts` - останні 50 постів
- `GET /posts/:id` - один пост
- `POST /posts` - створити пост, тіло `{"title": "...", "body": "...", "authorId": 1}`

## Локальний запуск

Потрібен Docker.

```
cp .env.example .env
docker compose up -d --build
```

У `.env` треба вписати свій пароль замість CHANGE_ME. API буде на http://localhost:3000. Дані бази лежать у volume і не зникають після `docker compose down`.

## Як це розгорнуто в AWS

Вся інфраструктура описана в Terraform у папці `terraform/`:

- VPC з двома публічними і двома приватними підмережами
- ECR - приватний реєстр образів
- RDS PostgreSQL у приватних підмережах, без публічної адреси
- ECS Fargate - запуск контейнера
- Application Load Balancer з health check на `/health`
- security groups: інтернет -> балансувальник -> застосунок -> база
- роль для GitHub Actions через OIDC

Пароль до бази задається в `terraform/terraform.tfvars`, цей файл не комітиться (приклад у `terraform.tfvars.example`).

Розгортання:

```
cd terraform
terraform init
terraform apply -var="image_tag=<хеш коміту>"
```

Видалення всього:

```
terraform destroy -var="image_tag=<хеш коміту>"
```

## Автоматичний деплой

`.github/workflows/deploy.yml` - при пуші в `main` збирає образ, пушить його в ECR з тегом, рівним хешу коміту, і оновлює сервіс в ECS. В AWS заходить через OIDC і роль, ключів доступу в GitHub немає.

## Структура

```
src/index.ts                  сервер
prisma/schema.prisma          моделі бази
prisma/migrations/            міграції
prisma.config.ts              конфіг prisma
Dockerfile                    збірка образу
compose.yaml                  локальний запуск з базою
terraform/                    інфраструктура AWS
.github/workflows/deploy.yml  CI/CD
```
