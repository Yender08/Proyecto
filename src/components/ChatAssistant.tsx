"use client";

import { useEffect, useRef, useState } from "react";
import { ErrorText, buttonClass, inputClass } from "@/components/ui";
import { BusIcon, ChatIcon, CloseIcon, LocateIcon, SendIcon, WalkIcon } from "@/components/icons";
import { apiRequest } from "@/lib/apiClient";
import { MAX_MESSAGE_LENGTH, type ChatReply, type ChatTrip } from "@/lib/chat/types";
import { formatDistance, formatDuration } from "@/lib/format";
import type { Point } from "@/lib/geo";

interface Entry {
  role: "user" | "assistant";
  content: string;
  trip?: ChatTrip;
  needsLocation?: boolean;
}

const GREETING =
  "¡Hola! Dime de dónde sales y a dónde vas, y te busco la mejor forma de llegar en transporte público.";

const SUGGESTIONS = ["¿Qué rutas hay?", "Quiero ir desde mi ubicación", "¿Cómo uso la página?"];

/** Resumen del viaje con los datos del planificador, no con los que redacta la IA. */
function TripCard({ trip, onShow }: { trip: ChatTrip; onShow: () => void }) {
  const rides = trip.result.legs.filter((leg) => leg.kind === "RIDE");
  return (
    <div className="mt-2 rounded-lg border border-slate-200 bg-white p-3">
      <div className="text-base font-semibold tabular-nums text-slate-900">
        {formatDuration(trip.result.totalSeconds)}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600">
        {rides.map((leg, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold text-white"
            style={{ backgroundColor: leg.routeColor }}
          >
            <BusIcon size={13} />
            {leg.routeCode}
          </span>
        ))}
        <span className="inline-flex items-center gap-1">
          <WalkIcon size={14} />
          {formatDistance(trip.result.totalWalkMeters)}
        </span>
      </div>
      <button type="button" onClick={onShow} className={buttonClass("primary", "sm", "mt-3 w-full")}>
        Ver en el mapa
      </button>
    </div>
  );
}

export default function ChatAssistant({ onShowTrip }: { onShowTrip: (trip: ChatTrip) => void }) {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<Point | null>(null);

  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [entries, sending, error, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    // El botón vuelve a existir en el siguiente dibujado.
    requestAnimationFrame(() => openButtonRef.current?.focus());
  }

  async function send(text: string, point: Point | null = location) {
    const content = text.trim();
    if (!content || sending) return;
    const next: Entry[] = [...entries, { role: "user", content }];
    setEntries(next);
    setDraft("");
    setError(null);
    setSending(true);
    const response = await apiRequest<ChatReply>(
      "/api/chat",
      "El asistente no pudo responder. Intenta de nuevo.",
      {
        method: "POST",
        body: { messages: next.map(({ role, content }) => ({ role, content })), location: point },
      },
    );
    setSending(false);
    if (!response.ok) {
      // El mensaje vuelve al cuadro de texto para no tener que escribirlo otra vez.
      setEntries(entries);
      setDraft(content);
      setError(response.error);
      return;
    }
    const { reply, trip, needsLocation } = response.data;
    setEntries([...next, { role: "assistant", content: reply, trip, needsLocation }]);
  }

  function shareLocation() {
    if (!("geolocation" in navigator)) {
      setError("Tu navegador no permite compartir la ubicación. Escribe de dónde sales.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const point: Point = [pos.coords.latitude, pos.coords.longitude];
        setLocation(point);
        send("Ya compartí mi ubicación, salgo desde aquí.", point);
      },
      () => setError("No se pudo obtener tu ubicación. Escribe de dónde sales."),
      { timeout: 15000 },
    );
  }

  if (!open) {
    return (
      <button
        ref={openButtonRef}
        type="button"
        onClick={() => setOpen(true)}
        className={buttonClass(
          "primary",
          "md",
          "absolute right-3 bottom-[calc(var(--map-overlay-bottom,0px)_+_2rem)] z-[1050] rounded-full shadow-lg",
        )}
      >
        <ChatIcon />
        Asistente
      </button>
    );
  }

  const last = entries.at(-1);

  return (
    <section
      role="dialog"
      aria-label="Asistente de viajes"
      onKeyDown={(e) => e.key === "Escape" && close()}
      className="absolute inset-x-2 bottom-2 z-[1200] flex h-[min(34rem,calc(100%-1rem))] flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-xl sm:left-auto sm:w-96 lg:right-3 lg:bottom-3"
    >
      <header className="flex items-center justify-between border-b border-slate-200 bg-white py-2 pr-2 pl-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <ChatIcon className="text-brand-700" />
          Asistente
        </h2>
        <button
          type="button"
          onClick={close}
          aria-label="Cerrar asistente"
          className="focus-ring flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
        >
          <CloseIcon />
        </button>
      </header>

      <div
        ref={listRef}
        role="log"
        aria-live="polite"
        className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 text-sm"
      >
        {[{ role: "assistant", content: GREETING } as Entry, ...entries].map((entry, i) => (
          <div key={i} className={entry.role === "user" ? "ml-10 text-right" : "mr-6"}>
            <p
              className={`inline-block rounded-xl px-3 py-2 text-left break-words whitespace-pre-line ${
                entry.role === "user"
                  ? "bg-brand-700 text-white"
                  : "border border-slate-200 bg-white text-slate-800"
              }`}
            >
              {entry.content}
            </p>
            {entry.trip && (
              <TripCard
                trip={entry.trip}
                onShow={() => {
                  onShowTrip(entry.trip!);
                  close();
                }}
              />
            )}
          </div>
        ))}

        {entries.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => send(s)}
                disabled={sending}
                className={buttonClass("accent", "sm")}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {last?.needsLocation && !sending && (
          <button type="button" onClick={shareLocation} className={buttonClass("accent", "sm")}>
            <LocateIcon size={14} />
            Compartir mi ubicación
          </button>
        )}

        {sending && <p className="text-slate-500">Buscando…</p>}
        {error && <ErrorText>{error}</ErrorText>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
        className="border-t border-slate-200 bg-white p-3"
      >
        <div className="flex gap-2">
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder="Escribe tu pregunta"
            aria-label="Mensaje para el asistente"
            // 16 px en móvil: con menos, el iPhone acerca la pantalla al escribir.
            className={`${inputClass} text-base sm:text-sm`}
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            aria-label="Enviar"
            className={buttonClass("primary", "md", "shrink-0 px-3")}
          >
            <SendIcon />
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Responde una IA y puede equivocarse. No escribas datos personales.
        </p>
      </form>
    </section>
  );
}
