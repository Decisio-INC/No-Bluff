import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#111111",
          color: "#FFFFFF",
          padding: "72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "12px",
              backgroundColor: "#1B4BFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: "22px",
            }}
          >
            N
          </div>
          <span style={{ fontSize: "28px", fontWeight: 800, letterSpacing: "-0.03em" }}>
            NO BLUFF
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div style={{ fontSize: "68px", fontWeight: 700, lineHeight: 1.05 }}>
            On arrête de faire semblant.
          </div>
          <div style={{ fontSize: "30px", color: "#93C5FD" }}>
            Tes critères. Tes envies. Ta compatibilité réciproque.
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "22px", color: "#9CA3AF" }}>
          <span>Carte sur table · Réservé aux adultes (18+)</span>
          <span style={{ color: "#FFFFFF" }}>no-bluff.vercel.app</span>
        </div>
      </div>
    ),
    size
  );
}
