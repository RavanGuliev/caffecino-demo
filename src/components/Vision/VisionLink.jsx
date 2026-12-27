import { Link } from "react-router-dom";
import { PiPushPinBold } from "react-icons/pi";
import useLocalized from "../../hooks/useLocalized";

export default function VisionLink() {
  const { t } = useLocalized();
  return (
    <Link
      to="/vision"
      aria-label={t("vision_nav")}
      title={t("vision_nav")}
      className="grid place-items-center h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 ring-1 ring-white/15 text-white transition-colors"
    >
      <PiPushPinBold size={18} />
    </Link>
  );
}
