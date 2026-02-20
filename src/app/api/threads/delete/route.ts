import { NextResponse } from "next/server";
import { z } from "zod";

import {
  deleteThreadPost,
  getDeleteQuotaStatus,
  ThreadsApiError,
} from "@/lib/meta/threads-api";
import { resolveAccessTokenForAccount } from "@/lib/meta/token-store";
import { createClient } from "@/lib/supabase/server";

const DeletePayloadSchema = z.object({
  selectedIds: z.array(z.string().min(1)).min(1).max(500),
});

type DeleteFailure = {
  id: string;
  message: string;
  status?: number;
};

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

  const parsed = DeletePayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const selectedIds = Array.from(new Set(parsed.data.selectedIds));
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
    const quotaBefore = await getDeleteQuotaStatus(accessToken, account.provider_user_id);
    const allowedCount = Math.min(quotaBefore.remaining, selectedIds.length);
    const deleteTargets = selectedIds.slice(0, allowedCount);
    const skippedDueToQuota = selectedIds.length - deleteTargets.length;
    const deletedIds: string[] = [];
    const failures: DeleteFailure[] = [];

    if (!deleteTargets.length) {
      return NextResponse.json(
        {
          requested: selectedIds.length,
          attempted: 0,
          deleted: 0,
          deletedIds,
          failures,
          skippedDueToQuota,
          quotaBefore,
          quotaAfter: quotaBefore,
          message: "No deletion quota available right now.",
        },
        { status: 429 },
      );
    }

    for (const postId of deleteTargets) {
      try {
        const result = await deleteThreadPost({
          accessToken,
          postId,
        });
        if (result.success) {
          deletedIds.push(result.deleted_id || postId);
        } else {
          failures.push({
            id: postId,
            message: "Delete endpoint returned non-success response.",
          });
        }
      } catch (error) {
        if (error instanceof ThreadsApiError) {
          failures.push({
            id: postId,
            message: error.message,
            status: error.status,
          });

          if (error.status === 429) {
            break;
          }
        } else {
          failures.push({
            id: postId,
            message: error instanceof Error ? error.message : "Unknown delete error.",
          });
        }
      }
    }

    let quotaAfter = quotaBefore;
    try {
      quotaAfter = await getDeleteQuotaStatus(accessToken, account.provider_user_id);
    } catch {
      quotaAfter = {
        ...quotaBefore,
        usage: quotaBefore.usage + deletedIds.length,
        remaining: Math.max(0, quotaBefore.remaining - deletedIds.length),
      };
    }

    return NextResponse.json({
      requested: selectedIds.length,
      attempted: deleteTargets.length,
      deleted: deletedIds.length,
      deletedIds,
      failures,
      skippedDueToQuota,
      quotaBefore,
      quotaAfter,
      message:
        failures.length > 0
          ? "Deletion completed with partial failures."
          : "Deletion completed.",
    });
  } catch (error) {
    const message =
      error instanceof ThreadsApiError
        ? `Threads API error: ${error.message}`
        : error instanceof Error
          ? error.message
          : "Unexpected delete error";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}

