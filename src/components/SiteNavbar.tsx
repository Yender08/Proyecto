import Link from "next/link";
import BrandMark from "@/components/BrandMark";
import { buttonClass } from "@/components/ui";

export default function SiteNavbar() {
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 text-base font-semibold tracking-tight text-slate-900">
          <BrandMark />
          Muévete Maracaibo
        </Link>
        <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
          <Link href="/" className="focus-ring rounded hover:text-brand-700">
            Planificador
          </Link>
          <Link
            href="/admin/login"
            className={buttonClass("secondary")}
          >
            Panel operador
          </Link>
        </nav>
      </div>
    </header>
  );
}
