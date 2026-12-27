import { Link } from "react-router-dom";
import { IoIosArrowBack } from "react-icons/io";
import { GoSearch } from "react-icons/go";
import LanguageSwitcher from "../UI/LanguageSwitcher";
import FavoritesLink from "../Favorites/FavoritesLink";
import { useSettings } from "../../hooks/useSettings";
import GameLink from "../Game/GameLink";
import useLocalized from "../../hooks/useLocalized";

function MenuHeader({ title, onSearchToggle }) {
  const { t } = useLocalized();
  const { logoUrl } = useSettings();
  const btn =
    "grid place-items-center h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 ring-1 ring-white/15 text-white transition-colors";

  return (
    <header className="sticky top-0 z-40 bg-brand-900/95 backdrop-blur-md">
      <div className="mx-auto max-w-6xl h-16 flex items-center justify-between gap-3 px-4 md:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/" className={btn} aria-label={t("all_categories")}>
            <IoIosArrowBack size={20} />
          </Link>
          <Link to="/" className="shrink-0 hidden sm:block">
            <img src={logoUrl} alt="Caffecino" className="h-9 w-9 rounded-xl object-cover ring-1 ring-white/15" />
          </Link>
          <h1 className="font-display text-base sm:text-lg font-semibold text-white truncate">{title}</h1>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button onClick={onSearchToggle} className={btn} aria-label={t("search")}>
            <GoSearch size={17} />
          </button>
          <GameLink />
          <FavoritesLink />
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}

export default MenuHeader;
