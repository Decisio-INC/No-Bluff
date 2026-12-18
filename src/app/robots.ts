import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "https://no-bluff.vercel.app";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/rejoindre", "/mentions-legales", "/confidentialite", "/cgu"],
        disallow: ["/app/", "/api/", "/auth"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
