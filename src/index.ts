import "dotenv/config";
import express from "express";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const app = express();
app.use(express.json());

function parseId(value: string): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

app.get("/health", (_req, res) => {
  res.json({ status: "ok", version: "1.1" });
});

app.post("/authors", async (req, res) => {
  const { name } = req.body ?? {};
  if (typeof name !== "string" || name.length === 0) {
    res.status(400).json({ error: "name is required" });
    return;
  }
  const author = await prisma.author.create({ data: { name } });
  res.status(201).json(author);
});

app.get("/authors/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid id" });
    return;
  }
  const author = await prisma.author.findUnique({
    where: { id },
    include: { _count: { select: { posts: true } } },
  });
  if (!author) {
    res.status(404).json({ error: "not found" });
    return;
  }
  res.json(author);
});

app.get("/posts", async (_req, res) => {
  const posts = await prisma.post.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { author: { select: { id: true, name: true } } },
  });
  res.json(posts);
});

app.get("/posts/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid id" });
    return;
  }
  const post = await prisma.post.findUnique({
    where: { id },
    include: { author: { select: { id: true, name: true } } },
  });
  if (!post) {
    res.status(404).json({ error: "not found" });
    return;
  }
  res.json(post);
});

app.post("/posts", async (req, res) => {
  const { title, body, authorId } = req.body ?? {};
  if (typeof title !== "string" || title.length === 0 || typeof body !== "string" || !Number.isInteger(authorId)) {
    res.status(400).json({ error: "title, body and authorId are required" });
    return;
  }
  const author = await prisma.author.findUnique({ where: { id: authorId } });
  if (!author) {
    res.status(404).json({ error: "author not found" });
    return;
  }
  const post = await prisma.post.create({ data: { title, body, authorId } });
  res.status(201).json(post);
});

const port = Number(process.env.PORT ?? 3000);
const server = app.listen(port, "0.0.0.0", () => {
  console.log(`API listening on port ${port}`);
});

function shutdown(signal: string) {
  console.log(`${signal} received, shutting down`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
