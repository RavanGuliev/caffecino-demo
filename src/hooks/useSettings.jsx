import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getSettings } from "../api/api";
import { HERO_IMAGE, cafeInfo } from "../data/mockData";

// Kafe məlumatları (admin paneldən idarə olunur). API cavab verməyənə qədər demo data göstərilir.
export const DEFAULT_LOGO = "/icon-192.png";
const DEFAULT_FAVICON = "/favicon.ico";
const fallback = { ...cafeInfo, hero_image: HERO_IMAGE, logo: null, favicon: null };
const SettingsContext = createContext({ ...fallback, logoUrl: DEFAULT_LOGO, refresh: () => {} });

// Brauzer tabındakı ikon (admin paneldən yüklənən favikon)
function applyFavicon(url) {
  const href = url || DEFAULT_FAVICON;
  let link = document.querySelector('link[rel~="icon"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  if (link.getAttribute("href") !== href) {
    link.href = href;
    link.type = /\.png(\?|$)/i.test(href) ? "image/png" : "";
  }
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(fallback);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(
    () =>
      getSettings()
        .then((s) => {
          // boş dəyərlər demo datanı əzməsin, amma silinmiş loqo/favikon həqiqətən silinsin
          const clean = Object.fromEntries(Object.entries(s || {}).filter(([, v]) => v != null && v !== ""));
          setSettings({ ...fallback, ...clean });
        })
        .catch((err) => console.error("Error loading settings:", err))
        .finally(() => setLoaded(true)),
    []
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    applyFavicon(settings.favicon);
  }, [settings.favicon]);

  const value = useMemo(() => ({ ...settings, loaded, logoUrl: settings.logo || DEFAULT_LOGO, refresh }), [settings, loaded, refresh]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
