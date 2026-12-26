import clsx from "clsx";

/** Símbolo de la marca: una "M" trazada como un recorrido entre dos paradas. */
export default function BrandMark({
  className = "h-9 w-9",
  inverted = false,
}: {
  className?: string;
  /** Versión clara, para fondos oscuros. */
  inverted?: boolean;
}) {
  return (
    <span
      className={clsx(
        "inline-flex shrink-0 items-center justify-center rounded-lg",
        inverted ? "bg-white text-brand-800" : "bg-brand-800 text-white",
        className
      )}
    >
      <svg width="66%" height="66%" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M5 18V6l7 7 7-7v12"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="5" cy="18.5" r="2.8" fill="currentColor" />
        <circle cx="19" cy="18.5" r="2.8" fill="#f2b233" />
      </svg>
    </span>
  );
}
