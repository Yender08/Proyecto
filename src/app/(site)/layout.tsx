import SiteNavbar from "@/components/SiteNavbar";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col lg:h-dvh lg:min-h-0">
      {/* En móvil el planificador es solo el mapa: sin encabezado ni pie. */}
      <div className="hidden lg:block">
        <SiteNavbar />
      </div>
      <main className="flex-1 lg:min-h-0">{children}</main>
      <footer className="hidden lg:block border-t border-slate-200 bg-white px-6 py-2.5 text-xs text-slate-500">
        Muévete Maracaibo — rutas y paradas registradas por los operadores del sistema de transporte.
      </footer>
    </div>
  );
}
