import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Buildora — Construction Materials Marketplace",
    short_name: "Buildora",
    description: "Multi-vendor marketplace for building materials, finishing products and verified suppliers.",
    start_url: "/en",
    display: "standalone",
    background_color: "#0a4a38",
    theme_color: "#0f6f54",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
