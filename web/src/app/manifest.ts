import type { MetadataRoute } from "next";

/** Installable on phones (add to home screen): opens straight into the report form. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Trunçgil İSG",
    short_name: "İSG",
    description: "Sahadaki tehlikeleri bildirin, iş emirlerini terminine kadar izleyin.",
    lang: "tr",
    start_url: "/bildirimler/yeni",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#faf7f5",
    theme_color: "#e31e24",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Yeni bildirim",
        url: "/bildirimler/yeni",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Bildirimlerim",
        url: "/bildirimlerim",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
