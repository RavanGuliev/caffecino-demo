import { Link } from "react-router-dom";
import { useSettings } from "../../hooks/useSettings";

export default function Logo({ compact = false }) {
  const { logoUrl } = useSettings();
  return (
    <Link to="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0" aria-label="Caffecino">
      <img
        src={logoUrl}
        alt=""
        className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg sm:rounded-xl object-cover ring-1 ring-white/15 shadow-sm"
      />
      {!compact && (
        <span className="font-display text-[15px] sm:text-[19px] font-semibold tracking-[0.14em] sm:tracking-[0.18em] text-white leading-none max-[439px]:text-[11px] max-[439px]:tracking-[0.08em] max-[369px]:hidden">
          CAFFECINO
        </span>
      )}
    </Link>
  );
}
