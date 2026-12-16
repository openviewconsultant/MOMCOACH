import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El CSS va dentro del HTML para que no bloquee el primer pintado en móvil.
  experimental: { inlineCss: true },
  images: {
    // Portadas del blog subidas al Storage público de Supabase.
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }],
  },
  async redirects() {
    // Respaldo del redirect www -> sin www. Está apagado por defecto a
    // propósito: mientras Vercel (Settings → Domains) redirija el dominio sin
    // www hacia www, activarlo crearía un bucle infinito. Activar con
    // ENABLE_WWW_REDIRECT=true solo después de cambiar el dominio principal.
    if (process.env.ENABLE_WWW_REDIRECT !== "true") return [];
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.themomcoaching.com" }],
        destination: "https://themomcoaching.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
