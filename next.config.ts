import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite abrir el servidor de desarrollo a través de un túnel de Cloudflare.
  allowedDevOrigins: ["*.trycloudflare.com"],
};

export default nextConfig;
