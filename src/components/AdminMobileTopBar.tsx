"use client";

import { useState } from "react";
import AdminNav from "@/components/AdminNav";
import BrandMark from "@/components/BrandMark";
import { CloseIcon, MenuIcon } from "@/components/icons";

export default function AdminMobileTopBar({ name, role }: { name: string; role: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="sticky top-0 z-[1500] lg:hidden">
      <div className="flex h-14 items-center justify-between bg-brand-950 px-4">
        <div className="flex items-center gap-2.5">
          <BrandMark inverted className="h-8 w-8" />
          <span className="text-sm font-semibold text-white">Panel de operación</span>
        </div>
        <button
          onClick={() => setOpen(true)}
          aria-label="Abrir menú"
          aria-expanded={open}
          className="-mr-2 flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-brand-900"
        >
          <MenuIcon size={22} />
        </button>
      </div>

      {open && (
        // z-index muy por encima de los controles internos de Leaflet
        // (z-index: 1000), que de otro modo se montan encima del menú.
        <div className="fixed inset-0 z-[2000]">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col bg-brand-950 shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-white/10 pr-2 pl-6">
              <span className="text-sm font-semibold text-white">Menú</span>
              <button
                onClick={() => setOpen(false)}
                aria-label="Cerrar menú"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-brand-900"
              >
                <CloseIcon size={20} />
              </button>
            </div>
            <AdminNav name={name} role={role} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
