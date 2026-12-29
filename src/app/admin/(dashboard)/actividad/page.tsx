import Link from "next/link";
import { DataTable, Field, PageHeader, badgeClass, buttonClass, inputClass } from "@/components/ui";
import { ACTIONS, SESSION_ACTIONS, type ActionType } from "@/lib/activityTypes";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { requireAdminPage } from "@/lib/requireAuth";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

type Search = { usuario?: string | string[]; tipo?: string | string[]; pagina?: string | string[] };

const single = (value: string | string[] | undefined) => (typeof value === "string" ? value : "");

export default async function AdminActividadPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  await requireAdminPage();

  const params = await searchParams;
  const userId = single(params.usuario);
  const type = single(params.tipo);
  const page = Math.min(Math.max(1, Math.floor(Number(single(params.pagina))) || 1), 10_000);

  const [users, rows] = await Promise.all([
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, email: true } }),
    prisma.activityLog.findMany({
      where: {
        ...(userId && { userId }),
        ...(type === "sesiones" && { action: { in: SESSION_ACTIONS } }),
        ...(type === "cambios" && { action: { notIn: SESSION_ACTIONS } }),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      // Uno de más, para saber si hay otra página.
      take: PAGE_SIZE + 1,
    }),
  ]);

  const pageHref = (n: number) =>
    `/admin/actividad?${new URLSearchParams({ usuario: userId, tipo: type, pagina: String(n) })}`;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Actividad"
        description="Inicios de sesión y cambios hechos en el panel, del más reciente al más antiguo."
      />

      {/* La clave reinicia los menús cuando se llega con otros filtros. */}
      <form key={`${userId}|${type}`} className="flex flex-wrap items-end gap-3">
        <Field label="Usuario" className="w-full sm:w-64">
          <select name="usuario" defaultValue={userId} className={inputClass}>
            <option value="">Todos</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Mostrar" className="w-full sm:w-48">
          <select name="tipo" defaultValue={type} className={inputClass}>
            <option value="">Todo</option>
            <option value="sesiones">Inicios de sesión</option>
            <option value="cambios">Cambios</option>
          </select>
        </Field>
        <button className={buttonClass("secondary")}>Filtrar</button>
      </form>

      <DataTable
        columns={["Fecha y hora", "Usuario", "Acción", "Detalle", "Localidad aproximada", "IP"]}
        loading={false}
        empty={rows.length === 0}
        emptyText="No hay actividad registrada con estos filtros."
      >
        {rows.slice(0, PAGE_SIZE).map((row) => {
          const action = ACTIONS[row.action as ActionType];
          return (
            <tr key={row.id} className="hover:bg-slate-50">
              <td className="whitespace-nowrap tabular-nums">{formatDateTime(row.createdAt)}</td>
              <td>
                <div className="font-semibold">{row.userName}</div>
                <div className="text-xs text-slate-600">{row.userEmail}</div>
              </td>
              <td>
                <span className={badgeClass(action?.tone ?? "neutral", "whitespace-nowrap")}>
                  {action?.label ?? row.action}
                </span>
              </td>
              <td className="break-words text-slate-700">{row.detail ?? "—"}</td>
              <td>{row.location ?? "Desconocida"}</td>
              <td className="font-mono text-xs">{row.ip ?? "—"}</td>
            </tr>
          );
        })}
      </DataTable>

      {(page > 1 || rows.length > PAGE_SIZE) && (
        <nav aria-label="Páginas" className="flex items-center justify-between gap-3">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className={buttonClass("secondary")}>
              Más recientes
            </Link>
          ) : (
            <span />
          )}
          {rows.length > PAGE_SIZE && (
            <Link href={pageHref(page + 1)} className={buttonClass("secondary")}>
              Más antiguas
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
