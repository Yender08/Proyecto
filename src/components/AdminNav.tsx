"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ActivityIcon,
  DashboardIcon,
  ExternalIcon,
  LogoutIcon,
  RouteIcon,
  UsersIcon,
} from "@/components/icons";

const ADMIN_LINKS = [
  { href: "/admin", label: "Panel general", icon: DashboardIcon, exact: true },
  { href: "/admin/rutas", label: "Rutas", icon: RouteIcon },
  { href: "/admin/usuarios", label: "Usuarios", icon: UsersIcon, adminOnly: true },
  { href: "/admin/actividad", label: "Actividad", icon: ActivityIcon, adminOnly: true },
];

const ROLE_LABEL: Record<string, string> = {
  ADMIN: "Administrador",
  OPERATOR: "Operador",
};

const itemClass =
  "flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-300";

/** Navegación y cuenta del operador: barra lateral en escritorio, menú en móvil. */
export default function AdminNav({
  name,
  role,
  onNavigate,
}: {
  name: string;
  role: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <>
      <nav aria-label="Panel de operación" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {ADMIN_LINKS.filter((l) => !l.adminOnly || role === "ADMIN").map(({ href, label, icon: LinkIcon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`${itemClass} ${
                active ? "bg-brand-700 text-white" : "text-brand-100 hover:bg-brand-900"
              }`}
            >
              <LinkIcon />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 px-3 py-4">
        <div className="mb-3 px-3">
          <div className="truncate text-sm font-medium text-white">{name}</div>
          <div className="text-xs text-brand-200">{ROLE_LABEL[role] ?? role}</div>
        </div>
        <Link
          href="/"
          onClick={onNavigate}
          className={`${itemClass} text-brand-100 hover:bg-brand-900`}
        >
          <ExternalIcon />
          Ver sitio público
        </Link>
        <button onClick={logout} className={`${itemClass} text-brand-100 hover:bg-brand-900`}>
          <LogoutIcon />
          Cerrar sesión
        </button>
      </div>
    </>
  );
}
