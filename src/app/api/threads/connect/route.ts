import { NextResponse } from "next/server";

import { buildThreadsAuthorizeUrl } from "@/lib/meta/threads-api";
import { createClient } from "@/lib/supabase/server";

const OAUTH_STATE_COOKIE = "threads_oauth_state";

function createOauthState() {
  return `${crypto.randomUUID()}-${Date.now()}`;
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", "/dashboard");
    loginUrl.searchParams.set("message", "Please sign in first.");
    return NextResponse.redirect(loginUrl);
  }

  const state = createOauthState();
  const authUrl = buildThreadsAuthorizeUrl(state);
  const response = NextResponse.redirect(authUrl);

  response.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });

  return response;
}

