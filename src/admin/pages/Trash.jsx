import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { FiCornerUpLeft, FiTrash2 } from "react-icons/fi";
import useLocalized, { formatPrice } from "../../hooks/useLocalized";
import { adminApi } from "../adminApi";
import { useFeedback } from "../components/Feedback";
import { Button, Card, EmptyState, PageHeader, Spinner, Thumb } from "../components/ui";
import useList from "../useList";

const GROUPS = [
  { key: "categories", label: "trash.categories" },
  { key: "sections", label: "trash.sections" },
  { key: "products", label: "trash.products" },
  { key: "lucky_offers", label: "trash.lucky" },
];

// "5 dəq əvvəl" kimi nisbi vaxt (Intl-in AZ dəstəyi natamam olduğu üçün öz tərcümələrimiz)
function timeAgo(iso, t) {
  const sec = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (sec < 60) return t("trash.just_now");
  if (sec < 3600) return t("trash.min_ago", { count: Math.floor(sec / 60) });
  if (sec < 86400) return t("trash.hour_ago", { count: Math.floor(sec / 3600) });
  return t("trash.day_ago", { count: Math.floor(sec / 86400) });
}

export default function Trash() {
  const { t } = useTranslation("admin");
  const { L } = useLocalized();
  const { toast, confirm } = useFeedback();
  const fetcher = useCallback(() => adminApi.trash.list(), []);
  const { items: data, setItems: setData, loading, reload } = useList(fetcher);
  const [busyId, setBusyId] = useState(null);

  const drop = (item) =>
    setData((d) => {
      const groupKey = item.type === "lucky-offers" ? "lucky_offers" : item.type;
      return { ...d, [groupKey]: d[groupKey].filter((x) => x.id !== item.id), total: d.total - 1 };
    });

  const restore = async (item) => {
    setBusyId(`${item.type}-${item.id}`);
    try {
      await adminApi.trash.restore(item.type, item.id);
      toast(t("trash.restored"));
      // valideyni də qayıda bilər — siyahını təzələ
      reload();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const forceDelete = (item) =>
    confirm({
      message: item.children
        ? t("trash.confirm_force_children", { name: L(item, "name"), count: item.children })
        : t("trash.confirm_force", { name: L(item, "name") }),
      confirmLabel: t("trash.force_delete"),
      onConfirm: async () => {
        await adminApi.trash.destroy(item.type, item.id);
        drop(item);
        toast(t("trash.force_deleted"));
      },
    });

  const emptyAll = () =>
    confirm({
      message: t("trash.confirm_empty", { count: data.total }),
      confirmLabel: t("trash.empty_all"),
      onConfirm: async () => {
        await adminApi.trash.empty();
        toast(t("trash.force_deleted"));
        reload();
      },
    });

  const total = data?.total || 0;

  return (
    <>
      <PageHeader
        title={t("trash.title")}
        subtitle={t("trash.subtitle")}
        actions={
          total > 0 && (
            <Button variant="danger-ghost" onClick={emptyAll}>
              <FiTrash2 /> {t("trash.empty_all")}
            </Button>
          )
        }
      />

      {loading && !data?.categories ? (
        <div className="py-20 grid place-items-center text-brand-700"><Spinner /></div>
      ) : total === 0 ? (
        <Card><EmptyState text={t("trash.empty")} /></Card>
      ) : (
        <div className="space-y-5">
          {GROUPS.filter((g) => data[g.key]?.length).map((g) => (
            <Card key={g.key} className="overflow-hidden">
              <div className="px-4 py-3 bg-brand-50/60 border-b border-sand flex items-center gap-2">
                <p className="text-xs font-bold uppercase tracking-widest text-brand-700">{t(g.label)}</p>
                <span className="text-xs font-semibold text-brand-950/40">{data[g.key].length}</span>
              </div>
              <ul className="divide-y divide-sand">
                {data[g.key].map((item) => (
                  <li key={item.id} className="flex items-center gap-3 px-4 py-3">
                    {g.key !== "sections" && <Thumb src={item.image} className="h-11 w-11 grayscale-[40%] opacity-80" />}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-brand-950 truncate">
                        {L(item, "name")}
                        {item.code && <span className="ml-2 font-mono text-xs text-brand-700">{item.code}</span>}
                      </p>
                      <p className="text-xs text-brand-950/50 truncate">
                        {[
                          item.parent && t("trash.in", { name: L(item.parent, "name") }),
                          item.children > 0 && t("trash.with_children", { count: item.children }),
                          item.price != null && formatPrice(item.price),
                          t("trash.deleted_ago", { time: timeAgo(item.deleted_at, t) }),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => restore(item)}
                      loading={busyId === `${item.type}-${item.id}`}
                    >
                      <FiCornerUpLeft /> <span className="hidden sm:inline">{t("trash.restore")}</span>
                    </Button>
                    <button
                      type="button"
                      title={t("trash.force_delete")}
                      onClick={() => forceDelete(item)}
                      className="grid place-items-center h-8 w-8 rounded-lg text-red-500 hover:bg-red-50 transition"
                    >
                      <FiTrash2 size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
