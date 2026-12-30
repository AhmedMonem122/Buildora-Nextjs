import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/en", "/ar", "/en/products", "/ar/products", "/en/vendors", "/ar/vendors"],
        disallow: [
          "/en/account",
          "/ar/account",
          "/en/cart",
          "/ar/cart",
          "/en/checkout",
          "/ar/checkout",
          "/en/orders",
          "/ar/orders",
          "/en/messages",
          "/ar/messages",
          "/en/notifications",
          "/ar/notifications",
          "/en/vendor",
          "/ar/vendor",
          "/en/admin",
          "/ar/admin",
          "/en/login",
          "/ar/login",
          "/en/register",
          "/ar/register",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
