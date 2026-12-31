/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // lets phones/laptops on the same Wi-Fi open the dev server
  allowedDevOrigins: ["192.168.1.39", "*.trycloudflare.com"],
  // PostgreSQL drivers load their own files, so they stay outside the bundle
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  // Excel and CSV lead uploads (3 MB limit, checked in app/admin/actions.ts)
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  images: { formats: ["image/avif", "image/webp"] },
};
export default nextConfig;
