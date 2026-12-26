"use client";

import dynamic from "next/dynamic";

const LazyMap = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[55vh] rounded-xl border border-slate-200 bg-slate-100 animate-pulse flex items-center justify-center text-sm text-slate-500">
      Cargando mapa…
    </div>
  ),
});

export default LazyMap;
