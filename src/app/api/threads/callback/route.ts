import { NextResponse } from "next/server";

import {
  exchangeCodeForShortLivedToken,
  exchangeForLongLivedToken,
  getThreadsMe,
  ThreadsApiError,
} from "@/lib/meta/threads-api";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const OAUTH_STATE_COOKIE = "threads_oauth_state";

function readCookie(request: Request, name: string) {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const match = cookieHeader
    .split(";")
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith(`${name}=`));

  if (!match) {
    return null;
  }

  const rawValue = match.slice(name.length + 1);

  try {
    return decodeURIComponent(rawValue);
  } catch {
    return rawValue;
  }
}

function redirectToDashboard(requestUrl: string, message: string) {
  const redirectUrl = new URL("/dashboard", requestUrl);
  redirectUrl.searchParams.set("message", message);
  return redirectUrl;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const state = requestUrl.searchParams.get("state");
  const errorReason = requestUrl.searchParams.get("error_reason");
  const errorDescription = requestUrl.searchParams.get("error_description");

  if (!code) {
    const message = errorDescription || errorReason || "Missing authorization code.";
    return NextResponse.redirect(redirectToDashboard(request.url, message));
  }

  const expectedState = readCookie(request, OAUTH_STATE_COOKIE);

  if (!state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(redirectToDashboard(request.url, "Invalid OAuth state. Try again."));
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", "/dashboard");
    loginUrl.searchParams.set("message", "Session expired. Please sign in again.");
    return NextResponse.redirect(loginUrl);
  }

  try {
    const shortToken = await exchangeCodeForShortLivedToken(code);
    let accessToken = shortToken.access_token;
    let tokenType: string | undefined;
    let expiresIn = 3600;

    try {
      const longToken = await exchangeForLongLivedToken(shortToken.access_token);
      accessToken = longToken.access_token;
      tokenType = longToken.token_type;
      expiresIn = longToken.expires_in ?? expiresIn;
    } catch {
      tokenType = "bearer";
    }

    const profile = await getThreadsMe(accessToken);
    const admin = createAdminClient();
    const nowIso = new Date().toISOString();
    const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

    const { data: account, error: accountError } = await admin
      .from("connected_accounts")
      .upsert(
        {
          user_id: user.id,
          provider: "threads",
          provider_user_id: String(profile.id || shortToken.user_id),
          username: profile.username ?? null,
          updated_at: nowIso,
        },
        { onConflict: "user_id,provider" },
      )
      .select("id")
      .single();

    if (accountError || !account) {
      throw new Error(accountError?.message || "Unable to store connected account.");
    }

    const { error: tokenError } = await admin.from("oauth_tokens").upsert(
      {
        account_id: account.id,
        access_token: accessToken,
        refresh_token: null,
        token_type: tokenType ?? "bearer",
        scopes: process.env.META_THREADS_SCOPES
          ? process.env.META_THREADS_SCOPES.split(",").map((scope) => scope.trim())
          : ["threads_basic"],
        expires_at: expiresAt,
        updated_at: nowIso,
      },
      { onConflict: "account_id" },
    );

    if (tokenError) {
      throw new Error(tokenError.message);
    }

    const response = NextResponse.redirect(
      redirectToDashboard(request.url, "Threads account connected."),
    );
    response.cookies.set(OAUTH_STATE_COOKIE, "", {
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (error) {
    const message =
      error instanceof ThreadsApiError
        ? `Threads API error: ${error.message}`
        : "Could not connect Threads account.";
    const response = NextResponse.redirect(redirectToDashboard(request.url, message));
    response.cookies.set(OAUTH_STATE_COOKIE, "", {
      path: "/",
      maxAge: 0,
    });
    return response;
  }
}
