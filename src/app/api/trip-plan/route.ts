import { NextResponse } from "next/server";
import { loadRoutesForPlanner } from "@/lib/routesForPlanner";
import { planTrip } from "@/lib/routing";

// El planificador puede verificar varios puntos de abordaje contra el
// ruteo peatonal real antes de responder; se amplía el límite por defecto
// de la función para que esas consultas tengan tiempo de completarse.
export const maxDuration = 60;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  // parseFloat y no Number: Number(null) es 0 y un parámetro ausente pasaría por válido.
  const [fromLat, fromLng, toLat, toLng] = ["fromLat", "fromLng", "toLat", "toLng"].map((key) =>
    parseFloat(searchParams.get(key) ?? "")
  );

  if ([fromLat, fromLng, toLat, toLng].some((n) => !Number.isFinite(n))) {
    return NextResponse.json(
      { error: "Parámetros fromLat/fromLng/toLat/toLng inválidos" },
      { status: 400 }
    );
  }

  const result = await planTrip(
    await loadRoutesForPlanner(),
    [fromLat, fromLng],
    [toLat, toLng]
  );

  if (!result) {
    return NextResponse.json(
      { error: "No se encontró una ruta posible entre esos puntos" },
      { status: 404 }
    );
  }

  return NextResponse.json(result);
}
