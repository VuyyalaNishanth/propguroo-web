import { readSheet } from "read-excel-file/node";
import { parseCsv } from "./csv";

/** The first sheet of an uploaded Excel or CSV file as text, row by row. */
export async function readTable(file: unknown): Promise<string[][] | { error: string }> {
  if (!(file instanceof File) || !file.size) return { error: "Choose an Excel or CSV file." };
  if (file.size > 3_000_000) return { error: "The file is larger than 3 MB. Please split it." };
  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    if (/\.xlsx$/i.test(file.name)) return (await readSheet(bytes)).map((r) => r.map((c) => (c === null ? "" : String(c).trim())));
    if (/\.csv$/i.test(file.name)) return parseCsv(bytes.toString("utf8"));
    return { error: "Only .xlsx and .csv files work. In Excel, use Save As to convert an older .xls file." };
  } catch {
    return { error: "This file could not be read. Please check it opens in Excel and try again." };
  }
}
