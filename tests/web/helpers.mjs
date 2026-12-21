import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
export const books = JSON.parse(readFileSync(join(here, "../../fixtures/data/books.json"), "utf8"));
export const keys = JSON.parse(readFileSync(join(here, "../../fixtures/data/search/keys.json"), "utf8"));
