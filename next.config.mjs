import { readdirSync } from "node:fs";

// The first part of every page address, for the "not found" check in middleware.ts. Read from the folders, so a new page is never missed.
const pages = ["app", "app/(site)", "app/(app)"].flatMap((d) => readdirSync(new URL(`./${d}/`, import.meta.url), { withFileTypes: true }).filter((f) => f.isDirectory() && /^[a-z0-9]/.test(f.name)).map((f) => f.name));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: { SITE_PAGES: pages.join(",") },
  // lets phones/laptops on the same Wi-Fi open the dev server
  allowedDevOrigins: ["192.168.1.39", "*.trycloudflare.com"],
  // PostgreSQL drivers load their own files, so they stay outside the bundle
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  // Excel and CSV lead uploads (3 MB limit, checked in app/admin/actions.ts)
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  images: { formats: ["image/avif", "image/webp"] },
};
export default nextConfig;
