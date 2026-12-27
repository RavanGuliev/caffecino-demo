import { useEffect } from "react";

const BRAND = "Caffecino";

// Səhifə başlığı və meta description (axtarış motorları və paylaşma üçün)
export default function useDocumentTitle(title, description) {
  useEffect(() => {
    document.title = title ? `${title} — ${BRAND}` : BRAND;
    if (description) {
      document.querySelector('meta[name="description"]')?.setAttribute("content", description);
    }
  }, [title, description]);
}
