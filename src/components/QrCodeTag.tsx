"use client";

import { useMemo } from "react";
import QRCode from "qrcode";

interface QrCodeTagProps {
  url?: string;
  size?: number;
  label?: string;
  sublabel?: string;
  dark?: boolean;
}

export function QrCodeTag({
  url = "https://no-bluff.vercel.app/rejoindre?utm_source=qr_tag",
  size = 156,
  label = "Photographiez pour ouvrir l'app",
  sublabel = "no-bluff.vercel.app/rejoindre",
  dark = false,
}: QrCodeTagProps) {
  const { modulesCount, cells } = useMemo(() => {
    const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
    const count = qr.modules.size;
    const data = qr.modules.data;
    const filled: Array<{ x: number; y: number }> = [];
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) {
        if (data[y * count + x]) {
          filled.push({ x, y });
        }
      }
    }
    return { modulesCount: count, cells: filled };
  }, [url]);

  const margin = 2;
  const viewSize = modulesCount + margin * 2;

  return (
    <div
      className={`inline-flex flex-col items-center gap-2.5 rounded-[24px] p-4 border ${
        dark
          ? "bg-white/5 border-white/15 text-white"
          : "bg-white border-[#E3E6EC] text-[#111111] shadow-sm"
      }`}
    >
      <div className="rounded-2xl bg-white p-2.5 border border-[#E3E6EC]">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${viewSize} ${viewSize}`}
          shapeRendering="crispEdges"
          role="img"
          aria-label={`QR code vers ${url}`}
        >
          <rect width={viewSize} height={viewSize} fill="#FFFFFF" />
          {cells.map((cell) => (
            <rect
              key={`${cell.x}-${cell.y}`}
              x={cell.x + margin}
              y={cell.y + margin}
              width={1}
              height={1}
              fill="#111111"
            />
          ))}
        </svg>
      </div>
      <div className="text-center leading-tight">
        <div className="text-xs font-bold">{label}</div>
        <div className={`text-[11px] mt-0.5 ${dark ? "text-white/60" : "text-[#666B75]"}`}>
          {sublabel}
        </div>
      </div>
    </div>
  );
}
