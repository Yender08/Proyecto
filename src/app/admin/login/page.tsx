"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import BrandMark from "@/components/BrandMark";
import { ErrorText, Field, buttonClass, inputClass } from "@/components/ui";
import { ArrowLeftIcon } from "@/components/icons";
import { apiRequest } from "@/lib/apiClient";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const result = await apiRequest("/api/auth/login", "No se pudo iniciar sesión", {
      method: "POST",
      body: { email, password },
    });
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-brand-950 px-4 py-10">
      <div className="w-full max-w-sm">
        <form onSubmit={handleSubmit} className="space-y-5 rounded-xl bg-white p-6 shadow-xl sm:p-8">
          <div>
            <BrandMark className="h-11 w-11" />
            <h1 className="mt-5 text-2xl font-semibold tracking-tight text-slate-900">
              Panel de operación
            </h1>
            <p className="mt-1 text-sm text-slate-600">Muévete Maracaibo, gestión de movilidad</p>
          </div>

          <Field label="Correo">
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={inputClass}
            />
          </Field>

          <Field label="Contraseña">
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className={inputClass}
            />
          </Field>

          {error && <ErrorText>{error}</ErrorText>}

          <button type="submit" disabled={loading} className={buttonClass("primary", "md", "w-full")}>
            {loading ? "Ingresando…" : "Ingresar"}
          </button>

          <p className="text-xs text-slate-500">
            Por seguridad se registran los accesos, con su dirección IP y localidad aproximada, y
            los cambios hechos en el panel.
          </p>
        </form>

        <Link
          href="/"
          className="mt-6 flex items-center justify-center gap-1.5 text-sm font-medium text-brand-100 hover:text-white"
        >
          <ArrowLeftIcon size={16} />
          Volver al planificador
        </Link>
      </div>
    </div>
  );
}
