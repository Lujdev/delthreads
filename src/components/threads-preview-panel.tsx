"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

type ItemKind = "publication" | "repost" | "reply";

type PreviewItem = {
  id: string;
  kind: ItemKind;
  text?: string;
  media_type?: string;
  timestamp?: string;
  permalink?: string;
  is_quote_post?: boolean;
  reposted_post?: string;
};

type DeleteQuota = {
  usage: number;
  total: number;
  remaining: number;
  duration: number;
};

type Breakdown = {
  publication: number;
  repost: number;
  reply: number;
};

type PreviewResponse = {
  totalFetched: number;
  totalMatched: number;
  fetchedBreakdown: Breakdown;
  matchedBreakdown: Breakdown;
  items: PreviewItem[];
  paging: {
    after?: string;
    before?: string;
  } | null;
  quota: DeleteQuota | null;
  error?: string;
};

type DeleteResponse = {
  requested: number;
  attempted: number;
  deleted: number;
  deletedIds: string[];
  failures: Array<{
    id: string;
    message: string;
    status?: number;
  }>;
  skippedDueToQuota: number;
  quotaBefore: DeleteQuota;
  quotaAfter: DeleteQuota;
  message: string;
  error?: string;
};

type DeleteStatsResponse = {
  totalDeleted: number;
  series: Array<{
    day: string;
    deleted: number;
  }>;
  error?: string;
};

type ThreadsPreviewPanelProps = {
  connected: boolean;
};

const TAB_OPTIONS: Array<{ key: "all" | ItemKind; label: string }> = [
  { key: "all", label: "Todo" },
  { key: "publication", label: "Publicaciones" },
  { key: "repost", label: "Reposts" },
  { key: "reply", label: "Respuestas" },
];

function formatDate(value?: string) {
  if (!value) return "sin fecha";
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return value;
  return new Date(parsed).toLocaleString();
}

export function ThreadsPreviewPanel({ connected }: ThreadsPreviewPanelProps) {
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [loadingStats, setLoadingStats] = useState(false);
  const [limit, setLimit] = useState(300);
  const [since, setSince] = useState("");
  const [until, setUntil] = useState("");
  const [query, setQuery] = useState("");
  const [onlyQuotes, setOnlyQuotes] = useState(false);
  const [onlyReposts, setOnlyReposts] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | ItemKind>("all");

  const [typeText, setTypeText] = useState(true);
  const [typeImage, setTypeImage] = useState(true);
  const [typeVideo, setTypeVideo] = useState(true);
  const [typeCarousel, setTypeCarousel] = useState(true);
  const [typeAudio, setTypeAudio] = useState(true);
  const [typeRepostFacade, setTypeRepostFacade] = useState(true);

  const [response, setResponse] = useState<PreviewResponse | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteStats, setDeleteStats] = useState<DeleteStatsResponse | null>(null);

  const mediaTypes = useMemo(() => {
    const values: string[] = [];
    if (typeText) values.push("TEXT_POST");
    if (typeImage) values.push("IMAGE");
    if (typeVideo) values.push("VIDEO");
    if (typeCarousel) values.push("CAROUSEL_ALBUM");
    if (typeAudio) values.push("AUDIO");
    if (typeRepostFacade) values.push("REPOST_FACADE");
    return values;
  }, [typeAudio, typeCarousel, typeImage, typeRepostFacade, typeText, typeVideo]);

  const visibleItems = useMemo(() => {
    if (!response) return [];
    if (activeTab === "all") return response.items;
    return response.items.filter((item) => item.kind === activeTab);
  }, [activeTab, response]);

  const selectedCount = selectedIds.size;
  const selectedVisibleCount = useMemo(
    () => visibleItems.filter((item) => selectedIds.has(item.id)).length,
    [selectedIds, visibleItems],
  );
  const quotaRemaining = response?.quota?.remaining ?? null;
  const quotaTotal = response?.quota?.total ?? null;
  const estimatedAllowedDeleteCount =
    quotaRemaining === null ? selectedCount : Math.min(selectedCount, quotaRemaining);

  const loadDeleteStats = useCallback(async () => {
    if (!connected) {
      setDeleteStats(null);
      return;
    }

    setLoadingStats(true);
    try {
      const result = await fetch("/api/threads/delete-stats?days=14", { method: "GET" });
      const payload = (await result.json()) as DeleteStatsResponse;
      if (!result.ok) {
        throw new Error(payload.error || "No se pudo cargar historial de borrados.");
      }
      setDeleteStats(payload);
    } catch {
      setDeleteStats(null);
    } finally {
      setLoadingStats(false);
    }
  }, [connected]);

  useEffect(() => {
    void loadDeleteStats();
  }, [loadDeleteStats]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!connected) {
      toast.error("Conecta una cuenta de Threads primero.");
      return;
    }

    setLoading(true);

    try {
      const result = await fetch("/api/threads/preview", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          limit,
          perPage: 100,
          since: since || undefined,
          until: until || undefined,
          query: query || undefined,
          quoteOnly: onlyQuotes || undefined,
          repostOnly: onlyReposts || undefined,
          mediaTypes,
        }),
      });

      const payload = (await result.json()) as PreviewResponse;
      if (!result.ok) {
        throw new Error(payload.error || "Preview request failed.");
      }

      setResponse(payload);
      setSelectedIds(new Set(payload.items.map((item) => item.id)));
      setActiveTab("all");
      setConfirmDelete(false);
      toast.success(`Preview listo (${payload.totalMatched} coincidencias).`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected preview error.";
      toast.error(message);
      setResponse(null);
      setSelectedIds(new Set());
    } finally {
      setLoading(false);
    }
  }

  async function deleteSelectedPosts() {
    if (!connected) {
      toast.error("Conecta una cuenta de Threads primero.");
      return;
    }

    if (!response) {
      toast.error("Ejecuta preview antes de borrar.");
      return;
    }

    if (!confirmDelete) {
      toast.error("Confirma la eliminacion antes de continuar.");
      return;
    }

    if (!selectedCount) {
      toast.error("No hay posts seleccionados.");
      return;
    }

    setDeleting(true);
    try {
      const result = await fetch("/api/threads/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          selectedIds: Array.from(selectedIds),
        }),
      });

      const payload = (await result.json()) as DeleteResponse;
      if (!result.ok && !payload.deletedIds) {
        throw new Error(payload.error || "Delete request failed.");
      }

      const deletedIdSet = new Set(payload.deletedIds ?? []);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const id of deletedIdSet) {
          next.delete(id);
        }
        return next;
      });
      setResponse((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          quota: payload.quotaAfter ?? prev.quota,
          items: prev.items.filter((item) => !deletedIdSet.has(item.id)),
          totalMatched: Math.max(0, prev.totalMatched - deletedIdSet.size),
          matchedBreakdown: {
            publication: prev.items.filter(
              (item) => item.kind === "publication" && !deletedIdSet.has(item.id),
            ).length,
            repost: prev.items.filter((item) => item.kind === "repost" && !deletedIdSet.has(item.id))
              .length,
            reply: prev.items.filter((item) => item.kind === "reply" && !deletedIdSet.has(item.id)).length,
          },
        };
      });
      setConfirmDelete(false);
      await loadDeleteStats();

      if ((payload.failures?.length ?? 0) > 0) {
        toast(payload.message || "Borrado parcial completado.");
      } else {
        toast.success(`Eliminados ${payload.deleted} post(s).`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected delete error.";
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  }

  function toggleSelection(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function selectVisible() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const item of visibleItems) {
        next.add(item.id);
      }
      return next;
    });
  }

  function clearVisible() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const item of visibleItems) {
        next.delete(item.id);
      }
      return next;
    });
  }

  return (
    <section className="paper-card overflow-hidden rounded-3xl border border-border/70 p-6 md:p-7">
      <div className="relative rounded-2xl border border-border/60 bg-background/70 p-5">
        <div className="pointer-events-none absolute -top-20 right-0 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Eliminacion inteligente</h2>
            <p className="text-sm text-muted-foreground">
              Divide por publicaciones, reposts y respuestas. Carga hasta 1000 items por corrida.
            </p>
          </div>
          {response?.quota ? (
            <div className="rounded-xl border border-border/70 bg-background px-3 py-2 text-xs">
              <p>
                Cuota diaria: <strong>{response.quota.remaining}</strong> / {response.quota.total}
              </p>
            </div>
          ) : null}
        </div>

        <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-4">
          <label className="space-y-1 text-sm">
            <span>Resultados objetivo</span>
            <input
              type="number"
              min={1}
              max={1000}
              value={limit}
              onChange={(event) => setLimit(Number(event.target.value))}
              className="w-full rounded-xl border border-border bg-background px-3 py-2"
            />
          </label>
          <label className="space-y-1 text-sm">
            <span>Desde</span>
            <input
              type="date"
              value={since}
              onChange={(event) => setSince(event.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2"
            />
          </label>
          <label className="space-y-1 text-sm">
            <span>Hasta</span>
            <input
              type="date"
              value={until}
              onChange={(event) => setUntil(event.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2"
            />
          </label>
          <label className="space-y-1 text-sm md:col-span-1">
            <span>Texto contiene</span>
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="keyword"
              className="w-full rounded-xl border border-border bg-background px-3 py-2"
            />
          </label>

          <div className="md:col-span-4 flex flex-wrap gap-2 text-xs">
            {[
              [typeText, setTypeText, "TEXT"],
              [typeImage, setTypeImage, "IMAGE"],
              [typeVideo, setTypeVideo, "VIDEO"],
              [typeCarousel, setTypeCarousel, "CAROUSEL"],
              [typeAudio, setTypeAudio, "AUDIO"],
              [typeRepostFacade, setTypeRepostFacade, "REPOST"],
            ].map(([enabled, setter, label]) => (
              <button
                key={label as string}
                type="button"
                onClick={() => (setter as (cb: (value: boolean) => boolean) => void)((v) => !v)}
                className={`rounded-full border px-3 py-1 transition ${enabled ? "bg-primary text-primary-foreground" : "bg-background"}`}
              >
                {label as string}
              </button>
            ))}
          </div>

          <div className="md:col-span-4 flex flex-wrap items-center gap-4 text-sm">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={onlyQuotes}
                onChange={(event) => setOnlyQuotes(event.target.checked)}
              />
              Solo quote posts
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={onlyReposts}
                onChange={(event) => setOnlyReposts(event.target.checked)}
              />
              Solo reposts
            </label>
            <button
              type="submit"
              disabled={loading || !connected}
              className="inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Cargando..." : "Run preview"}
            </button>
          </div>
        </form>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-4">
        <article className="rounded-2xl border border-border/60 bg-background/70 p-4">
          <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">Total borrado (14d)</p>
          <p className="mt-2 text-2xl font-bold">{deleteStats?.totalDeleted ?? 0}</p>
          <p className="mt-1 text-xs text-muted-foreground">{loadingStats ? "Actualizando..." : "Registro diario"}</p>
        </article>
        {(deleteStats?.series ?? []).slice(-3).map((point) => (
          <article key={point.day} className="rounded-2xl border border-border/60 bg-background/70 p-4">
            <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{point.day}</p>
            <p className="mt-2 text-2xl font-bold">{point.deleted}</p>
            <p className="mt-1 text-xs text-muted-foreground">eliminados</p>
          </article>
        ))}
      </div>

      {response ? (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="text-muted-foreground">
              fetched: {response.totalFetched} | matched: {response.totalMatched} | selected: {selectedCount}
            </p>
            <div className="flex flex-wrap gap-2">
              {TAB_OPTIONS.map((option) => {
                const count =
                  option.key === "all"
                    ? response.totalMatched
                    : response.matchedBreakdown[option.key as ItemKind];
                const active = activeTab === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setActiveTab(option.key)}
                    className={`rounded-full border px-3 py-1 text-xs transition ${active ? "bg-primary text-primary-foreground" : "bg-background"}`}
                  >
                    {option.label} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-background/60 p-3 text-sm">
            <p className="text-muted-foreground">
              En vista: {visibleItems.length} | Seleccionados en vista: {selectedVisibleCount}
            </p>
            <p className="text-xs text-muted-foreground">Mostrando {visibleItems.length} resultado(s) en esta lista.</p>
            <div className="flex gap-2">
              <button type="button" onClick={selectVisible} className="rounded-lg border border-border px-3 py-1">
                Seleccionar vista
              </button>
              <button type="button" onClick={clearVisible} className="rounded-lg border border-border px-3 py-1">
                Limpiar vista
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-destructive/30 bg-destructive/8 p-4">
            <p className="text-sm font-semibold">Zona de borrado</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Mantiene la cuota diaria de Threads (maximo 100 borrados por ventana movil de 24h).
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span>Seleccionados: {selectedCount}</span>
              <span>
                Permitidos ahora: {estimatedAllowedDeleteCount}
                {quotaTotal !== null ? ` de ${quotaTotal}` : ""}
              </span>
              {quotaRemaining !== null ? <span>Quota restante: {quotaRemaining}</span> : null}
            </div>
            <label className="mt-3 inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={confirmDelete}
                onChange={(event) => setConfirmDelete(event.target.checked)}
              />
              Entiendo que esta accion es permanente
            </label>
            <div className="mt-3">
              <button
                type="button"
                onClick={deleteSelectedPosts}
                disabled={!confirmDelete || !selectedCount || deleting}
                className="inline-flex items-center justify-center rounded-xl bg-destructive px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? "Eliminando..." : "Eliminar seleccion"}
              </button>
            </div>
          </div>

          <ul className="space-y-2">
            {visibleItems.map((item) => (
              <li key={item.id} className="rounded-xl border border-border/80 bg-background/80 p-3">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(item.id)}
                    onChange={() => toggleSelection(item.id)}
                    className="mt-1"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="rounded-full border border-border/70 px-2 py-0.5">{item.kind}</span>
                      <span>{item.media_type || "UNKNOWN"}</span>
                      <span>{formatDate(item.timestamp)}</span>
                    </div>
                    <p className="mt-1 text-sm">{item.text || "(no text)"}</p>
                    {item.permalink ? (
                      <a
                        href={item.permalink}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex text-xs underline underline-offset-4"
                      >
                        Abrir post
                      </a>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
