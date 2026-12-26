import AdminNav from "@/components/AdminNav";
import BrandMark from "@/components/BrandMark";

export default function AdminSidebar({ name, role }: { name: string; role: string }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col bg-brand-950 lg:flex">
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
        <BrandMark inverted />
        <div className="leading-tight">
          <div className="text-sm font-semibold text-white">Muévete Maracaibo</div>
          <div className="mt-0.5 text-xs text-brand-200">Panel de operación</div>
        </div>
      </div>
      <AdminNav name={name} role={role} />
    </aside>
  );
}
