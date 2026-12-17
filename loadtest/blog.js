import http from "k6/http";
import { check, sleep } from "k6";
import { Rate } from "k6/metrics";

const BASE_URL = __ENV.BASE_URL || "http://blog-alb-143003918.eu-central-1.elb.amazonaws.com";
const VUS = Number(__ENV.VUS || 50);
const SHORT = __ENV.SHORT === "1";

const cacheHit = new Rate("cache_hit");

export const options = {
  stages: SHORT
    ? [
        { duration: "30s", target: VUS },
        { duration: "90s", target: VUS },
        { duration: "10s", target: 0 },
      ]
    : [
        { duration: "2m30s", target: VUS },
        { duration: "5m", target: VUS },
        { duration: "2m", target: 0 },
      ],
  summaryTrendStats: ["avg", "min", "med", "p(95)", "p(99)", "max"],
};

const jsonHeaders = { "Content-Type": "application/json" };

export function setup() {
  const res = http.post(`${BASE_URL}/authors`, JSON.stringify({ name: "Load test author" }), {
    headers: jsonHeaders,
  });
  return { authorId: res.json("id") };
}

function read(url, name) {
  const res = http.get(url, { tags: { name } });
  check(res, { [`${name} 200`]: (r) => r.status === 200 });
  return res;
}

export default function (data) {
  const created = http.post(
    `${BASE_URL}/posts`,
    JSON.stringify({ title: `Post ${__VU}-${__ITER}`, body: "Load test post", authorId: data.authorId }),
    { headers: jsonHeaders, tags: { name: "POST /posts" } },
  );
  check(created, { "POST /posts 201": (r) => r.status === 201 });
  const postId = created.status === 201 ? created.json("id") : 1;

  for (let i = 0; i < 4; i++) {
    const list = read(`${BASE_URL}/posts`, "GET /posts");
    cacheHit.add(list.headers["X-Cache"] === "HIT");
  }

  read(`${BASE_URL}/posts/${postId}`, "GET /posts/:id");
  read(`${BASE_URL}/posts/${postId}`, "GET /posts/:id");
  read(`${BASE_URL}/posts/${Math.max(1, Math.floor(Math.random() * postId))}`, "GET /posts/:id");
  read(`${BASE_URL}/authors/${data.authorId}`, "GET /authors/:id");
  read(`${BASE_URL}/authors/${data.authorId}`, "GET /authors/:id");

  sleep(1);
}
