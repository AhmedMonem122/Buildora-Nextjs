import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Buildora",
    short_name: "Buildora",
    description: "Multi-vendor marketplace for building materials.",
    start_url: "/en",
    display: "standalone",
    background_color: "#211a13",
    theme_color: "#b97a1e",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/apple-icon.svg", sizes: "180x180", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
