import { mkdir, writeFile } from "node:fs/promises";
import { generateNewsMLG2 } from "../src/index.js";

const sample = {
  id: 1,
  uuid: "7d9e2d15-8f1a-4c61-90a0-000000000001",
  headline: "IndraStra NewsML conformance fixture",
  author: "IndraStra Editorial Desk",
  language: "en",
  published_at: "2026-12-01T10:00:00Z",
  updated_at: "2026-12-02T10:00:00Z",
  version_number: 2,
  body_text: "A sample article body used to validate the NewsML-G2 2.36 Power schema."
};

await mkdir("tests/generated", { recursive: true });
await writeFile("tests/generated/newsitem-2.36.xml", generateNewsMLG2(sample), "utf8");
