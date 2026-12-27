import { useEffect, useRef } from "react";
import { PiPushPinFill } from "react-icons/pi";
import useLocalized from "../../hooks/useLocalized";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import { mountBoard } from "./board/engine";
import "./board/board.css";

// Kartlardakı əlyazma şrifti və endirilən şəkildəki Caffecino nişanı üçün
const FONTS = "https://fonts.googleapis.com/css2?family=Pacifico&family=Playpen+Sans:wght@500;600&family=Rubik:wght@500;600&display=swap";

export default function Vision() {
  const { t } = useLocalized();
  const ref = useRef(null);
  useDocumentTitle(t("vision_nav"));
  useEffect(() => mountBoard(ref.current), []);

  return (
    <main className="bg-brand-800 min-h-[70vh] px-4 md:px-6 pt-8 pb-16">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center gap-3.5 mb-6">
          <span className="grid place-items-center h-12 w-12 rounded-2xl bg-white/10 text-white shrink-0">
            <PiPushPinFill size={24} />
          </span>
          <div>
            <h1 className="font-display text-[26px] md:text-[30px] font-semibold text-white leading-tight">{t("vision_nav")}</h1>
            <p className="text-sm text-white/75">{t("vision_sub")}</p>
          </div>
        </div>
        <link rel="stylesheet" href={FONTS} />
        <div ref={ref} className="vb rounded-3xl ring-1 ring-white/15 shadow-card" />
      </div>
    </main>
  );
}
