import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NO BLUFF — Carte sur table",
    short_name: "NO BLUFF",
    description:
      "L'application de rencontre sans faux-semblants. Critères assumés et compatibilité réciproque sur 8 dimensions.",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFFFFF",
    theme_color: "#111111",
    lang: "fr-FR",
    categories: ["lifestyle", "social"],
    icons: [
      {
        src: "/icon",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
