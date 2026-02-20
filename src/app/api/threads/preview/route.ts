import { NextResponse } from "next/server";
import { z } from "zod";

import {
  getDeleteQuotaStatus,
  listThreads,
  ThreadsApiError,
  type ThreadsMedia,
} from "@/lib/meta/threads-api";
import { resolveAccessTokenForAccount } from "@/lib/meta/token-store";
import { createClient } from "@/lib/supabase/server";

const PreviewPayloadSchema = z.object({
  limit: z.number().int().min(1).max(100).optional(),
  after: z.string().min(1).optional(),
  since: z.string().optional(),
  until: z.string().optional(),
  mediaTypes: z.array(z.string().min(1)).optional(),
  quoteOnly: z.boolean().optional(),
  repostOnly: z.boolean().optional(),
  query: z.string().trim().max(280).optional(),
});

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

function applyFilters(items: ThreadsMedia[], filters: z.infer<typeof PreviewPayloadSchema>) {
  const mediaTypeSet = filters.mediaTypes?.length ? new Set(filters.mediaTypes) : null;
  const textQuery = filters.query?.toLowerCase();

  return items.filter((item) => {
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
    const response = await listThreads({
      accessToken,
      limit: payload.limit ?? 25,
      after: payload.after,
      since: sanitizeTimestamp(payload.since),
      until: sanitizeTimestamp(payload.until),
    });
    const filtered = applyFilters(response.data ?? [], payload).sort((a, b) => {
      const aTime = Date.parse(a.timestamp ?? "");
      const bTime = Date.parse(b.timestamp ?? "");
      return (Number.isNaN(bTime) ? 0 : bTime) - (Number.isNaN(aTime) ? 0 : aTime);
    });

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
      items: filtered,
      paging: response.paging?.cursors ?? null,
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
