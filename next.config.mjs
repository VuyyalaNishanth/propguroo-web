/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // lets phones/laptops on the same Wi-Fi open the dev server
  allowedDevOrigins: ["192.168.1.39", "*.trycloudflare.com"],
  images: { formats: ["image/avif", "image/webp"] },
};
export default nextConfig;
