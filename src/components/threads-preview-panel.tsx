"use client";

import { FormEvent, useMemo, useState } from "react";
import toast from "react-hot-toast";

type PreviewItem = {
  id: string;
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

type PreviewResponse = {
  totalFetched: number;
  totalMatched: number;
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

type ThreadsPreviewPanelProps = {
  connected: boolean;
};

export function ThreadsPreviewPanel({ connected }: ThreadsPreviewPanelProps) {
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [limit, setLimit] = useState(25);
  const [since, setSince] = useState("");
  const [until, setUntil] = useState("");
  const [query, setQuery] = useState("");
  const [onlyQuotes, setOnlyQuotes] = useState(false);
  const [onlyReposts, setOnlyReposts] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [typeText, setTypeText] = useState(true);
  const [typeImage, setTypeImage] = useState(true);
  const [typeVideo, setTypeVideo] = useState(true);
  const [typeCarousel, setTypeCarousel] = useState(true);
  const [typeAudio, setTypeAudio] = useState(true);
  const [typeRepostFacade, setTypeRepostFacade] = useState(true);
  const [response, setResponse] = useState<PreviewResponse | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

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

  const selectedCount = selectedIds.size;
  const quotaRemaining = response?.quota?.remaining ?? null;
  const quotaTotal = response?.quota?.total ?? null;
  const estimatedAllowedDeleteCount =
    quotaRemaining === null ? selectedCount : Math.min(selectedCount, quotaRemaining);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!connected) {
      toast.error("Connect a Threads account first.");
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
      setConfirmDelete(false);
      toast.success(`Preview loaded (${payload.totalMatched} match).`);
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
      toast.error("Confirm deletion before continuing.");
      return;
    }

    if (!selectedCount) {
      toast.error("No posts selected.");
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
        };
      });
      setConfirmDelete(false);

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

  function selectAll() {
    if (!response) return;
    setSelectedIds(new Set(response.items.map((item) => item.id)));
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  return (
    <section className="paper-card rounded-3xl border border-border/70 p-6 md:p-7">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Posts preview</h2>
          <p className="text-sm text-muted-foreground">
            Filter by date/type, review, then manually select posts before delete.
          </p>
        </div>
        {response?.quota ? (
          <div className="rounded-xl border border-border/70 bg-background/80 px-3 py-2 text-xs">
            <p>
              delete quota: <strong>{response.quota.remaining}</strong> / {response.quota.total}
            </p>
          </div>
        ) : null}
      </div>

      <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-4">
        <label className="space-y-1 text-sm">
          <span>Max posts</span>
          <input
            type="number"
            min={1}
            max={100}
            value={limit}
            onChange={(event) => setLimit(Number(event.target.value))}
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
          />
        </label>
        <label className="space-y-1 text-sm">
          <span>Since</span>
          <input
            type="date"
            value={since}
            onChange={(event) => setSince(event.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
          />
        </label>
        <label className="space-y-1 text-sm">
          <span>Until</span>
          <input
            type="date"
            value={until}
            onChange={(event) => setUntil(event.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
          />
        </label>
        <label className="space-y-1 text-sm md:col-span-1">
          <span>Text contains</span>
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="keyword"
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
          />
        </label>

        <div className="md:col-span-4 flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => setTypeText((v) => !v)}
            className={`rounded-full border px-3 py-1 ${typeText ? "bg-primary text-primary-foreground" : "bg-background"}`}
          >
            TEXT
          </button>
          <button
            type="button"
            onClick={() => setTypeImage((v) => !v)}
            className={`rounded-full border px-3 py-1 ${typeImage ? "bg-primary text-primary-foreground" : "bg-background"}`}
          >
            IMAGE
          </button>
          <button
            type="button"
            onClick={() => setTypeVideo((v) => !v)}
            className={`rounded-full border px-3 py-1 ${typeVideo ? "bg-primary text-primary-foreground" : "bg-background"}`}
          >
            VIDEO
          </button>
          <button
            type="button"
            onClick={() => setTypeCarousel((v) => !v)}
            className={`rounded-full border px-3 py-1 ${typeCarousel ? "bg-primary text-primary-foreground" : "bg-background"}`}
          >
            CAROUSEL
          </button>
          <button
            type="button"
            onClick={() => setTypeAudio((v) => !v)}
            className={`rounded-full border px-3 py-1 ${typeAudio ? "bg-primary text-primary-foreground" : "bg-background"}`}
          >
            AUDIO
          </button>
          <button
            type="button"
            onClick={() => setTypeRepostFacade((v) => !v)}
            className={`rounded-full border px-3 py-1 ${typeRepostFacade ? "bg-primary text-primary-foreground" : "bg-background"}`}
          >
            REPOST
          </button>
        </div>

        <div className="md:col-span-4 flex flex-wrap items-center gap-4 text-sm">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={onlyQuotes}
              onChange={(event) => setOnlyQuotes(event.target.checked)}
            />
            Quotes only
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={onlyReposts}
              onChange={(event) => setOnlyReposts(event.target.checked)}
            />
            Reposts only
          </label>
          <button
            type="submit"
            disabled={loading || !connected}
            className="inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Loading..." : "Run preview"}
          </button>
        </div>
      </form>

      {response ? (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="text-muted-foreground">
              fetched: {response.totalFetched} | matched: {response.totalMatched} | selected: {selectedCount}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={selectAll}
                className="rounded-lg border border-border px-3 py-1"
              >
                Select all
              </button>
              <button
                type="button"
                onClick={clearSelection}
                className="rounded-lg border border-border px-3 py-1"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-destructive/30 bg-destructive/8 p-4">
            <p className="text-sm font-semibold">Danger zone</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Selected posts are permanently removed from Threads. Quota allows up to 100 deletions per rolling 24h.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span>Selected: {selectedCount}</span>
              <span>
                Allowed now: {estimatedAllowedDeleteCount}
                {quotaTotal !== null ? ` of ${quotaTotal}` : ""}
              </span>
              {quotaRemaining !== null ? <span>Remaining quota: {quotaRemaining}</span> : null}
            </div>
            <label className="mt-3 inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={confirmDelete}
                onChange={(event) => setConfirmDelete(event.target.checked)}
              />
              I understand this action is permanent
            </label>
            <div className="mt-3">
              <button
                type="button"
                onClick={deleteSelectedPosts}
                disabled={!confirmDelete || !selectedCount || deleting}
                className="inline-flex items-center justify-center rounded-xl bg-destructive px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete selected posts"}
              </button>
            </div>
          </div>

          <ul className="space-y-2">
            {response.items.map((item) => (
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
                      <span>{item.media_type || "UNKNOWN"}</span>
                      <span>{item.timestamp || "no timestamp"}</span>
                    </div>
                    <p className="mt-1 text-sm">{item.text || "(no text)"}</p>
                    {item.permalink ? (
                      <a
                        href={item.permalink}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex text-xs underline underline-offset-4"
                      >
                        Open post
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
