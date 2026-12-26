import type { ReactNode } from "react";
import clsx from "clsx";

// Piezas visuales compartidas por el planificador y el panel de operación.

const BUTTON_VARIANTS = {
  primary: "bg-brand-700 text-white shadow-sm hover:bg-brand-800",
  secondary:
    "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400",
  accent: "border border-brand-300 bg-brand-50 text-brand-800 hover:bg-brand-100",
  danger: "border border-red-200 bg-white text-red-700 hover:bg-red-50 hover:border-red-300",
  record: "bg-red-600 text-white shadow-sm hover:bg-red-700",
};

const BUTTON_SIZES = {
  sm: "min-h-8 px-2.5 py-1 text-xs",
  md: "min-h-10 px-4 py-2 text-sm",
};

/** Clases de botón, para usarlas igual en <button> y en <Link>. */
export function buttonClass(
  variant: keyof typeof BUTTON_VARIANTS = "primary",
  size: keyof typeof BUTTON_SIZES = "md",
  className?: string,
) {
  return clsx(
    "focus-ring inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors",
    "disabled:cursor-not-allowed disabled:opacity-50",
    BUTTON_VARIANTS[variant],
    BUTTON_SIZES[size],
    className,
  );
}

export const inputClass =
  "w-full min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 transition-colors hover:border-slate-400 focus:border-brand-600 focus:outline-none focus:ring-3 focus:ring-brand-600/15";

export const selectClass = clsx(inputClass, "select-chevron pr-8");

/** Botón flotante sobre el mapa, según el tema del mapa. */
export function mapControlClass(dark: boolean) {
  return clsx(
    "focus-ring flex h-10 w-10 items-center justify-center rounded-lg border shadow-md transition-colors",
    dark
      ? "border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700"
      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
  );
}

const TONES = {
  neutral: "bg-slate-100 text-slate-600 ring-slate-500/20",
  success: "bg-emerald-50 text-emerald-800 ring-emerald-600/25",
  warning: "bg-amber-50 text-amber-800 ring-amber-600/30",
  danger: "bg-red-50 text-red-700 ring-red-600/20",
};

export type Tone = keyof typeof TONES;

export function badgeClass(tone: Tone, className?: string) {
  return clsx(
    "inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset",
    TONES[tone],
    className,
  );
}

/** Selector con aspecto de etiqueta de estado, para cambiarlo desde una tabla. */
export function StatusSelect<T extends string>({
  value,
  options,
  tone,
  label,
  onChange,
}: {
  value: T;
  options: Record<T, string>;
  tone: Tone;
  label: string;
  onChange: (value: T) => void;
}) {
  return (
    <select
      value={value}
      aria-label={label}
      onChange={(e) => onChange(e.target.value as T)}
      className={badgeClass(tone, "focus-ring select-chevron min-h-8 cursor-pointer pr-7")}
    >
      {(Object.entries(options) as [T, string][]).map(([v, text]) => (
        <option key={v} value={v}>
          {text}
        </option>
      ))}
    </select>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </div>
      {actions}
    </header>
  );
}

export function Card({
  title,
  children,
  className,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={clsx(
        "rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5",
        className,
      )}
    >
      {title && <h2 className="mb-4 text-sm font-semibold text-slate-900">{title}</h2>}
      {children}
    </section>
  );
}

/** Campo con su etiqueta: al envolver el control, tocar el texto lo enfoca. */
export function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={clsx("block", className)}>
      <span className="mb-1.5 block text-xs font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}

export function ErrorText({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      role="alert"
      className={clsx(
        "rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700",
        className,
      )}
    >
      {children}
    </p>
  );
}

/** Tabla del panel; en pantallas angostas se desplaza de lado sin recortarse. */
export function DataTable({
  columns,
  loading,
  empty,
  emptyText,
  children,
}: {
  columns: string[];
  loading: boolean;
  empty: boolean;
  emptyText: string;
  children: ReactNode;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
      <table className="w-full min-w-[640px] text-sm [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-3">
        <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-600">
          <tr>
            {columns.map((c, i) => (
              <th key={i} scope="col" className="font-medium whitespace-nowrap">
                {c || <span className="sr-only">Acciones</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {(loading || empty) && (
            <tr>
              <td colSpan={columns.length} className="text-center text-slate-500">
                <div className="py-6">{loading ? "Cargando…" : emptyText}</div>
              </td>
            </tr>
          )}
          {children}
        </tbody>
      </table>
    </div>
  );
}
