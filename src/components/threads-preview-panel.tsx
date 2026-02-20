"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ExternalLink, Loader2, TriangleAlert } from "lucide-react";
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
  { key: "all", label: "All" },
  { key: "publication", label: "Publications" },
  { key: "repost", label: "Reposts" },
  { key: "reply", label: "Replies" },
];

function formatDate(value?: string) {
  if (!value) return "No date";
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return value;
  return new Date(parsed).toLocaleString();
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatShortDay(day: string) {
  const parsed = Date.parse(day);
  if (Number.isNaN(parsed)) return day;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
  }).format(new Date(parsed));
}

function kindLabel(kind: ItemKind) {
  if (kind === "publication") return "Threads";
  if (kind === "repost") return "Repost";
  return "Reply";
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
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);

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

  const totalPages = Math.max(1, Math.ceil(visibleItems.length / pageSize));
  const currentPageSafe = Math.min(currentPage, totalPages);
  const pageStartIndex = (currentPageSafe - 1) * pageSize;
  const pagedItems = useMemo(
    () => visibleItems.slice(pageStartIndex, pageStartIndex + pageSize),
    [pageSize, pageStartIndex, visibleItems],
  );

  const selectedCount = selectedIds.size;
  const selectedVisibleCount = useMemo(
    () => visibleItems.filter((item) => selectedIds.has(item.id)).length,
    [selectedIds, visibleItems],
  );
  const selectedPageCount = useMemo(
    () => pagedItems.filter((item) => selectedIds.has(item.id)).length,
    [pagedItems, selectedIds],
  );

  const quotaRemaining = response?.quota?.remaining ?? null;
  const quotaTotal = response?.quota?.total ?? null;
  const estimatedAllowedDeleteCount =
    quotaRemaining === null ? selectedCount : Math.min(selectedCount, quotaRemaining);

  const selectedMediaCount = mediaTypes.length;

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
        throw new Error(payload.error || "Failed to load delete stats.");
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

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!connected) {
      toast.error("Connect a Threads account first.");
      return;
    }

    if (!selectedMediaCount) {
      toast.error("Select at least one media type.");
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
      setCurrentPage(1);
      setConfirmDelete(false);
      toast.success(`Preview ready (${payload.totalMatched} matched).`);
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
      toast.error("Connect a Threads account first.");
      return;
    }

    if (!response) {
      toast.error("Run preview before deleting.");
      return;
    }

    if (!confirmDelete) {
      toast.error("Confirm permanent delete before continuing.");
      return;
    }

    if (!selectedCount) {
      toast.error("No selected posts.");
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
        toast(payload.message || "Partial delete completed.");
      } else {
        toast.success(`Deleted ${payload.deleted} post(s).`);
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

  const latestSeries = (deleteStats?.series ?? []).slice(-3);

  return (
    <section id="threads-panel" className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 md:p-7">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Deletion task builder</h2>
            <p className="mt-1 text-sm text-slate-500">
              Configure filters, run preview, review the list and delete selected posts only.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
            {response?.quota ? (
              <>
                Daily quota: <strong>{response.quota.remaining}</strong> / {response.quota.total}
              </>
            ) : (
              <>Quota data will appear after preview.</>
            )}
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <label className="space-y-1 text-sm">
              <span className="font-medium text-slate-600">Target results</span>
              <input
                type="number"
                min={1}
                max={1000}
                value={limit}
                onChange={(event) => setLimit(Number(event.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none ring-blue-200 transition focus:ring-2"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-medium text-slate-600">Since</span>
              <input
                type="date"
                value={since}
                onChange={(event) => setSince(event.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none ring-blue-200 transition focus:ring-2"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-medium text-slate-600">Until</span>
              <input
                type="date"
                value={until}
                onChange={(event) => setUntil(event.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none ring-blue-200 transition focus:ring-2"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-medium text-slate-600">Contains text</span>
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="keyword"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none ring-blue-200 transition focus:ring-2"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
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
                onClick={() => (setter as (cb: (value: boolean) => boolean) => void)((value) => !value)}
                className={`rounded-full border px-3 py-1.5 transition ${
                  enabled
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                }`}
              >
                {label as string}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm">
            <label className="inline-flex items-center gap-2 text-slate-600">
              <input
                type="checkbox"
                checked={onlyQuotes}
                onChange={(event) => setOnlyQuotes(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Quote posts only
            </label>
            <label className="inline-flex items-center gap-2 text-slate-600">
              <input
                type="checkbox"
                checked={onlyReposts}
                onChange={(event) => setOnlyReposts(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Reposts only
            </label>
            <button
              type="submit"
              disabled={loading || !connected}
              className="inline-flex h-10 items-center justify-center rounded-md bg-blue-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running preview
                </span>
              ) : (
                "Run preview"
              )}
            </button>
          </div>
        </form>
      </section>

      <section id="activity" className="grid gap-6 md:grid-cols-3">
        <article>
          <p className="text-sm font-medium text-slate-500">Total Threads</p>
          <p className="mt-2 text-5xl font-extrabold tracking-tight">
            {formatNumber(response?.totalFetched ?? 0)}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {response ? `${formatNumber(response.totalMatched)} matched` : "Run preview to load"}
          </p>
        </article>
        <article>
          <p className="text-sm font-medium text-slate-500">Deleted (14d)</p>
          <p className="mt-2 text-5xl font-extrabold tracking-tight">
            {formatNumber(deleteStats?.totalDeleted ?? 0)}
          </p>
          <p className="mt-1 text-sm text-slate-500">{loadingStats ? "Updating..." : "Manual delete runs"}</p>
        </article>
        <article>
          <p className="text-sm font-medium text-slate-500">Pending</p>
          <p className="mt-2 text-5xl font-extrabold tracking-tight">{formatNumber(selectedCount)}</p>
          <p className="mt-1 text-sm text-slate-500">
            {quotaRemaining !== null ? `${quotaRemaining} quota remaining` : "Quota shown after preview"}
          </p>
        </article>
      </section>

      {latestSeries.length > 0 ? (
        <section className="grid gap-3 sm:grid-cols-3">
          {latestSeries.map((point) => (
            <article key={point.day} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                {formatShortDay(point.day)}
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{point.deleted}</p>
              <p className="text-xs text-slate-500">deleted posts</p>
            </article>
          ))}
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-2xl font-bold tracking-tight">Recent Threads</h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={selectVisible}
              className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              Select visible
            </button>
            <button
              type="button"
              onClick={clearVisible}
              className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              Clear visible
            </button>
          </div>
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <p>
            fetched {response?.totalFetched ?? 0} | matched {response?.totalMatched ?? 0} | selected{" "}
            {selectedCount}
          </p>
          <p>
            in view {visibleItems.length} | selected in view {selectedVisibleCount} | selected in page{" "}
            {selectedPageCount}
          </p>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          {TAB_OPTIONS.map((option) => {
            const count =
              option.key === "all" ? response?.totalMatched ?? 0 : response?.matchedBreakdown[option.key] ?? 0;
            const active = activeTab === option.key;
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => setActiveTab(option.key)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                }`}
              >
                {option.label} ({count})
              </button>
            );
          })}
        </div>

        {response ? (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-[920px] w-full border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-[0.12em] text-slate-400">
                    <th className="py-3 pr-4 font-semibold">Date</th>
                    <th className="py-3 pr-4 font-semibold">Platform</th>
                    <th className="py-3 pr-4 font-semibold">Content Preview</th>
                    <th className="py-3 pr-4 font-semibold">Status</th>
                    <th className="py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedItems.map((item) => {
                    const isSelected = selectedIds.has(item.id);
                    return (
                      <tr
                        key={item.id}
                        className="group border-b border-slate-100/90 text-sm transition-colors hover:bg-slate-50/70"
                      >
                        <td className="py-4 pr-4 text-slate-500">{formatDate(item.timestamp)}</td>
                        <td className="py-4 pr-4 font-medium text-slate-900">{kindLabel(item.kind)}</td>
                        <td className="max-w-[440px] py-4 pr-4 text-slate-600">
                          <p className="truncate">{item.text || "(no text)"}</p>
                          <p className="mt-1 text-xs uppercase tracking-[0.08em] text-slate-400">
                            {item.media_type || "UNKNOWN"}
                          </p>
                        </td>
                        <td className="py-4 pr-4">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isSelected ? "bg-amber-500" : "bg-slate-400"
                              }`}
                            />
                            <span className="text-sm text-slate-700">{isSelected ? "Pending" : "Ignored"}</span>
                          </span>
                        </td>
                        <td className="py-4 text-right">
                          <div className="inline-flex items-center gap-3">
                            {item.permalink ? (
                              <a
                                href={item.permalink}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center text-slate-400 transition-colors hover:text-blue-600"
                                aria-label={`Open thread ${item.id}`}
                              >
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            ) : null}
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelection(item.id)}
                              className="h-4 w-4 rounded border-slate-300"
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
              <p>
                Page {currentPageSafe} of {totalPages}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 text-xs">
                  Per page
                  <select
                    value={pageSize}
                    onChange={(event) => setPageSize(Number(event.target.value))}
                    className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
                  >
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPageSafe <= 1}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  First
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                  disabled={currentPageSafe <= 1}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                  disabled={currentPageSafe >= totalPages}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Next
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPageSafe >= totalPages}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Last
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
            <p className="text-sm text-slate-500">Run preview to load threads list and selection controls.</p>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-red-100 bg-red-50/70 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-red-700">
              <TriangleAlert className="h-4 w-4" />
              Danger zone
            </p>
            <p className="mt-1 text-sm text-red-800/80">
              Deletion is permanent and still capped by Threads official quota rules.
            </p>
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-red-900/80">
              <span>Selected: {selectedCount}</span>
              <span>
                Allowed now: {estimatedAllowedDeleteCount}
                {quotaTotal !== null ? ` of ${quotaTotal}` : ""}
              </span>
              {quotaRemaining !== null ? <span>Remaining quota: {quotaRemaining}</span> : null}
            </div>
          </div>
          <div className="min-w-[220px]">
            <label className="inline-flex items-center gap-2 text-sm text-red-900">
              <input
                type="checkbox"
                checked={confirmDelete}
                onChange={(event) => setConfirmDelete(event.target.checked)}
                className="h-4 w-4 rounded border-red-300"
              />
              I understand this action is permanent
            </label>
            <button
              type="button"
              onClick={deleteSelectedPosts}
              disabled={!confirmDelete || !selectedCount || deleting}
              className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-md bg-red-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-55"
            >
              {deleting ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </span>
              ) : (
                "Delete selection"
              )}
            </button>
          </div>
        </div>
      </section>
    </section>
  );
}
