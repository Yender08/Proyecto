"use client";

import dynamic from "next/dynamic";

const LazyPlannerMap = dynamic(() => import("./PlannerMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-slate-100 animate-pulse flex items-center justify-center text-sm text-slate-500">
      Cargando mapa…
    </div>
  ),
});

export default LazyPlannerMap;
