import { NextResponse } from "next/server";
import { z } from "zod";

import {
  getDeleteQuotaStatus,
  listThreadsReplies,
  listThreads,
  ThreadsApiError,
  type ThreadsMedia,
} from "@/lib/meta/threads-api";
import { resolveAccessTokenForAccount } from "@/lib/meta/token-store";
import { createClient } from "@/lib/supabase/server";

const PreviewPayloadSchema = z.object({
  limit: z.number().int().min(1).max(1000).optional(),
  perPage: z.number().int().min(1).max(100).optional(),
  after: z.string().min(1).optional(),
  since: z.string().optional(),
  until: z.string().optional(),
  mediaTypes: z.array(z.string().min(1)).optional(),
  quoteOnly: z.boolean().optional(),
  repostOnly: z.boolean().optional(),
  category: z.enum(["all", "publication", "repost", "reply"]).optional(),
  query: z.string().trim().max(280).optional(),
});

type ItemKind = "publication" | "repost" | "reply";

type CategorizedItem = ThreadsMedia & {
  kind: ItemKind;
};

function inferItemKind(item: ThreadsMedia): ItemKind {
  if (item.is_reply || item.replied_to) {
    return "reply";
  }

  if (item.reposted_post) {
    return "repost";
  }

  return "publication";
}

function sanitizeTimestamp(input?: string) {
  if (!input) {
    return undefined;
  }

  const parsed = Date.parse(input);
  if (Number.isNaN(parsed)) {
    return undefined;
  }

  return Math.floor(parsed / 1000).toString();
}

function applyFilters(items: CategorizedItem[], filters: z.infer<typeof PreviewPayloadSchema>) {
  const mediaTypeSet = filters.mediaTypes?.length ? new Set(filters.mediaTypes) : null;
  const textQuery = filters.query?.toLowerCase();

  return items.filter((item) => {
    if (filters.category && filters.category !== "all" && item.kind !== filters.category) {
      return false;
    }

    if (mediaTypeSet && !mediaTypeSet.has(item.media_type ?? "")) {
      return false;
    }

    if (filters.quoteOnly && !item.is_quote_post) {
      return false;
    }

    if (filters.repostOnly && !item.reposted_post) {
      return false;
    }

    if (textQuery && !(item.text ?? "").toLowerCase().includes(textQuery)) {
      return false;
    }

    return true;
  });
}

function summarizeByKind(items: CategorizedItem[]) {
  return items.reduce(
    (acc, item) => {
      acc[item.kind] += 1;
      return acc;
    },
    {
      publication: 0,
      repost: 0,
      reply: 0,
    } as Record<ItemKind, number>,
  );
}

async function collectPaginatedItems(
  mode: "threads" | "replies",
  params: {
    accessToken: string;
    since?: string;
    until?: string;
    targetCount: number;
    pageSize: number;
  },
) {
  const collected: ThreadsMedia[] = [];
  let cursor: string | undefined;
  let pages = 0;

  while (collected.length < params.targetCount && pages < 15) {
    const response =
      mode === "threads"
        ? await listThreads({
            accessToken: params.accessToken,
            limit: params.pageSize,
            after: cursor,
            since: params.since,
            until: params.until,
          })
        : await listThreadsReplies({
            accessToken: params.accessToken,
            limit: params.pageSize,
            after: cursor,
            since: params.since,
            until: params.until,
          });

    const chunk = response.data ?? [];
    if (!chunk.length) {
      break;
    }

    collected.push(...chunk);
    cursor = response.paging?.cursors?.after;
    pages += 1;

    if (!cursor) {
      break;
    }
  }

  return collected;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = PreviewPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const payload = parsed.data;
  const { data: account, error: accountError } = await supabase
    .from("connected_accounts")
    .select("id, provider_user_id, username")
    .eq("user_id", user.id)
    .eq("provider", "threads")
    .single();

  if (accountError || !account) {
    return NextResponse.json(
      { error: "No Threads account connected." },
      { status: 400 },
    );
  }

  try {
    const { accessToken } = await resolveAccessTokenForAccount(account.id);
    const targetCount = payload.limit ?? 300;
    const pageSize = payload.perPage ?? 100;
    const since = sanitizeTimestamp(payload.since);
    const until = sanitizeTimestamp(payload.until);

    const [threadsItems, replyItems] = await Promise.all([
      collectPaginatedItems("threads", {
        accessToken,
        since,
        until,
        targetCount,
        pageSize,
      }),
      collectPaginatedItems("replies", {
        accessToken,
        since,
        until,
        targetCount,
        pageSize,
      }),
    ]);

    const response = {
      data: [
        ...threadsItems.map((item) => ({ ...item, kind: inferItemKind(item) as ItemKind })),
        ...replyItems.map((item) => ({ ...item, kind: "reply" as const })),
      ],
    };

    const filtered = applyFilters(response.data ?? [], payload)
      .sort((a, b) => {
        const aTime = Date.parse(a.timestamp ?? "");
        const bTime = Date.parse(b.timestamp ?? "");
        return (Number.isNaN(bTime) ? 0 : bTime) - (Number.isNaN(aTime) ? 0 : aTime);
      })
      .slice(0, targetCount);
    const fetchedBreakdown = summarizeByKind(response.data);
    const matchedBreakdown = summarizeByKind(filtered);

    let quota: Awaited<ReturnType<typeof getDeleteQuotaStatus>> | null = null;
    try {
      quota = await getDeleteQuotaStatus(accessToken, account.provider_user_id);
    } catch {
      quota = null;
    }

    return NextResponse.json({
      connectedAccount: {
        providerUserId: account.provider_user_id,
        username: account.username,
      },
      quota,
      totalFetched: response.data?.length ?? 0,
      totalMatched: filtered.length,
      fetchedBreakdown,
      matchedBreakdown,
      items: filtered,
      paging: null,
    });
  } catch (error) {
    const message =
      error instanceof ThreadsApiError
        ? `Threads API error: ${error.message}`
        : error instanceof Error
          ? error.message
          : "Unexpected preview error";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
