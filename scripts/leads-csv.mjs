// Prints every saved enquiry as CSV, for Excel.
// On the server: docker exec propguroo-web node scripts/leads-csv.mjs > leads.csv
import fs from "node:fs";
import path from "node:path";

const file = path.join(process.env.PG_DATA_DIR || ".data", "leads.jsonl");
const cols = ["createdAt", "name", "phone", "kind", "project", "unit", "service", "city", "when", "message", "sourcePage", "repeat", "id"];
// A leading ' stops Excel running text typed by a visitor as a formula.
const cell = (v) => `"${String(v ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;

const lines = fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter(Boolean) : [];
console.log([...cols, "campaign", "partner"].join(","));
for (const line of lines) {
  try {
    const l = JSON.parse(line);
    console.log([...cols.map((c) => l[c]), l.attribution?.utm?.utm_campaign, l.attribution?.cp].map(cell).join(","));
  } catch {
    console.error("Skipped an unreadable line");
  }
}
