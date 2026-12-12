"use client";

import dynamic from "next/dynamic";
import React from "react";

const LazyDigitalTwinScene = dynamic(
  () => import("./DigitalTwinScene").then((m) => m.DigitalTwinScene),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full bg-gradient-to-b from-[#EBF1FA] to-[#DCE7F7] flex items-center justify-center">
        <div className="rounded-2xl bg-white/80 backdrop-blur-md border border-white px-6 py-4 shadow-lg text-xs font-bold text-[#2563EB]">
          Đang khởi tạo không gian 3D Digital Twin...
        </div>
      </div>
    ),
  }
);

export function DigitalTwinCanvas({
  blurred = false,
  autoRotate = false,
}: {
  blurred?: boolean;
  autoRotate?: boolean;
}) {
  return <LazyDigitalTwinScene blurred={blurred} autoRotate={autoRotate} />;
}
