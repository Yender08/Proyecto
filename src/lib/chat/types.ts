import type { Place } from "../geocode";
import type { TripPlanResult } from "../routing";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatTrip {
  origin: Place;
  destination: Place;
  result: TripPlanResult;
}

export interface ChatReply {
  reply: string;
  /** Viaje calculado por el planificador, para mostrarlo en el mapa. */
  trip?: ChatTrip;
  /** El pasajero quiere salir de donde está, pero no ha compartido su ubicación. */
  needsLocation?: boolean;
}

export const MAX_MESSAGE_LENGTH = 500;
