"use client";

import dynamic from "next/dynamic";

const LazyAdminMap = dynamic(() => import("./AdminMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[45vh] lg:h-[calc(100dvh-10rem)] rounded-xl border border-slate-200 bg-slate-100 animate-pulse flex items-center justify-center text-sm text-slate-500">
      Cargando mapa…
    </div>
  ),
});

export default LazyAdminMap;
