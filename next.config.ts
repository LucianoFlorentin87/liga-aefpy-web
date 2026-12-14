import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // exceljs (server-only, usado en las rutas de exportación) carga su lector
  // de .xlsx vía unzipper, que a su vez soporta S3 como fuente opcional con
  // un require('@aws-sdk/client-s3') perezoso — nunca lo ejecutamos (no leemos
  // xlsx desde S3), pero Turbopack igual intenta resolverlo en build si
  // exceljs queda bundleado. externalizarlo evita que lo intente: en
  // producción se resuelve con require() normal de Node, donde ese branch de
  // S3 jamás corre.
  serverExternalPackages: ["exceljs"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  experimental: {
    serverActions: {
      // Next.js rechaza el request ANTES de que corra nuestro código si supera
      // este límite (default 1MB) — sin pasar por los try/catch de las server
      // actions, así que se ve como un error genérico de servidor, no un
      // mensaje de validación. Lo subimos por encima del máximo real que
      // aceptamos nosotros mismos: logos hasta 2MB (src/lib/upload.ts) y el
      // PDF del reglamento hasta 15MB.
      bodySizeLimit: "20mb",
    },
  },
};

export default nextConfig;
