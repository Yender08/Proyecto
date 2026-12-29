"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Card,
  DataTable,
  ErrorText,
  Field,
  PageHeader,
  badgeClass,
  buttonClass,
  inputClass,
} from "@/components/ui";
import { PlusIcon } from "@/components/icons";
import { apiRequest } from "@/lib/apiClient";
import { MIN_PASSWORD_LENGTH } from "@/lib/userInput";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "OPERATOR";
  active: boolean;
  lastLogin?: { date: string; place: string };
}

/** Formulario abierto: uno nuevo, o el cambio de contraseña de un operador. */
type OpenForm = { kind: "new" } | { kind: "password"; user: UserRow } | null;

export default function UsersManager({ users }: { users: UserRow[] }) {
  const router = useRouter();
  const [form, setForm] = useState<OpenForm>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function openForm(next: OpenForm) {
    setForm(next);
    setName("");
    setEmail("");
    setPassword("");
    setError(null);
    setNotice(null);
  }

  async function save(url: string, method: string, body: unknown, done: string) {
    setSaving(true);
    setError(null);
    setNotice(null);
    const result = await apiRequest(url, "No se pudo guardar el cambio", { method, body });
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    openForm(null);
    setNotice(done);
    router.refresh();
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form?.kind === "password") {
      save(
        `/api/admin/users/${form.user.id}`,
        "PATCH",
        { password },
        `Contraseña de ${form.user.name} cambiada. Entrégasela por un medio seguro.`,
      );
    } else {
      save(
        "/api/admin/users",
        "POST",
        { name, email, password },
        `Operador ${name.trim()} creado. Entrégale su correo y contraseña por un medio seguro.`,
      );
    }
  }

  function toggleActive(user: UserRow) {
    if (user.active && !confirm(`¿Desactivar a ${user.name}? Se cerrará su sesión y no podrá entrar.`)) {
      return;
    }
    save(
      `/api/admin/users/${user.id}`,
      "PATCH",
      { active: !user.active },
      user.active ? `${user.name} ya no puede entrar.` : `${user.name} puede entrar de nuevo.`,
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Usuarios"
        description="Personal con acceso al panel. Los operadores gestionan rutas y paradas."
        actions={
          <button onClick={() => openForm({ kind: "new" })} className={buttonClass()}>
            <PlusIcon size={16} />
            Nuevo operador
          </button>
        }
      />

      {form && (
        <Card title={form.kind === "new" ? "Nuevo operador" : `Contraseña nueva para ${form.user.name}`}>
          <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
            <div className="grid gap-4 sm:grid-cols-3">
              {form.kind === "new" && (
                <>
                  <Field label="Nombre">
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      maxLength={100}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Correo">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      maxLength={200}
                      className={inputClass}
                    />
                  </Field>
                </>
              )}
              <Field label={`Contraseña (mínimo ${MIN_PASSWORD_LENGTH} caracteres)`}>
                {/* Visible a propósito: hay que copiarla para entregarla. */}
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  spellCheck={false}
                  className={inputClass}
                />
              </Field>
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={saving} className={buttonClass()}>
                {saving ? "Guardando…" : form.kind === "new" ? "Crear operador" : "Cambiar contraseña"}
              </button>
              <button type="button" onClick={() => openForm(null)} className={buttonClass("secondary")}>
                Cancelar
              </button>
            </div>
          </form>
        </Card>
      )}

      {error && <ErrorText>{error}</ErrorText>}
      {notice && (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800"
        >
          {notice}
        </p>
      )}

      <DataTable
        columns={["Usuario", "Rol", "Estado", "Último inicio de sesión", ""]}
        loading={false}
        empty={users.length === 0}
        emptyText="Aún no hay usuarios."
      >
        {users.map((u) => (
          <tr key={u.id} className="hover:bg-slate-50">
            <td>
              <div className="font-semibold">{u.name}</div>
              <div className="text-xs text-slate-600">{u.email}</div>
            </td>
            <td>{u.role === "ADMIN" ? "Administrador" : "Operador"}</td>
            <td>
              <span className={badgeClass(u.active ? "success" : "neutral")}>
                {u.active ? "Activo" : "Desactivado"}
              </span>
            </td>
            <td>
              {u.lastLogin ? (
                <>
                  <div className="whitespace-nowrap">{u.lastLogin.date}</div>
                  <div className="text-xs text-slate-600">{u.lastLogin.place}</div>
                </>
              ) : (
                <span className="text-slate-500">Sin registros</span>
              )}
            </td>
            <td>
              <div className="flex justify-end gap-2">
                <Link href={`/admin/actividad?usuario=${u.id}`} className={buttonClass("secondary", "sm")}>
                  Ver actividad
                </Link>
                {u.role === "OPERATOR" && (
                  <>
                    <button
                      onClick={() => openForm({ kind: "password", user: u })}
                      className={buttonClass("secondary", "sm")}
                    >
                      Contraseña
                    </button>
                    <button
                      onClick={() => toggleActive(u)}
                      disabled={saving}
                      className={buttonClass(u.active ? "danger" : "accent", "sm")}
                    >
                      {u.active ? "Desactivar" : "Activar"}
                    </button>
                  </>
                )}
              </div>
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}
