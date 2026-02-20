import { getThreadsConfig } from "./env";

type MetaErrorResponse = {
  error?: {
    message?: string;
    type?: string;
    code?: number;
  };
  error_message?: string;
  code?: number;
};

type ShortLivedTokenResponse = {
  access_token: string;
  user_id: string | number;
};

type LongLivedTokenResponse = {
  access_token: string;
  token_type?: string;
  expires_in?: number;
};

type ThreadsMeResponse = {
  id: string;
  username?: string;
  name?: string;
};

type ThreadsListResponse = {
  data: ThreadsMedia[];
  paging?: {
    cursors?: {
      before?: string;
      after?: string;
    };
  };
};

type ThreadsDeleteResponse = {
  success?: boolean;
  deleted_id?: string;
};

type ThreadsPublishingLimitResponse = {
  data?: Array<{
    delete_quota_usage?: number;
    delete_config?: {
      quota_total?: number;
      quota_duration?: number;
    };
  }>;
};

export type ThreadsMedia = {
  id: string;
  text?: string;
  media_type?: string;
  timestamp?: string;
  permalink?: string;
  is_quote_post?: boolean;
  quoted_post?: string;
  reposted_post?: string;
  is_reply?: boolean;
  replied_to?: {
    id?: string;
  };
  has_replies?: boolean;
  reply_audience?: string;
};

type ListThreadsParams = {
  accessToken: string;
  limit: number;
  after?: string;
  since?: string;
  until?: string;
};

type DeleteThreadPostParams = {
  accessToken: string;
  postId: string;
};

export class ThreadsApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: MetaErrorResponse,
  ) {
    super(message);
    this.name = "ThreadsApiError";
  }
}

async function parseResponse<T>(response: Response) {
  let data: T | MetaErrorResponse | null = null;

  try {
    data = (await response.json()) as T;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const details = data as MetaErrorResponse | null;
    const message =
      details?.error?.message ??
      details?.error_message ??
      `Threads API error (${response.status})`;
    throw new ThreadsApiError(message, response.status, details ?? undefined);
  }

  return data as T;
}

export function buildThreadsAuthorizeUrl(state: string) {
  const { appId, redirectUri, scopes } = getThreadsConfig();
  const url = new URL("https://threads.net/oauth/authorize");

  url.searchParams.set("client_id", appId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("scope", scopes.join(","));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("state", state);

  return url.toString();
}

export async function exchangeCodeForShortLivedToken(code: string) {
  const { appId, appSecret, redirectUri } = getThreadsConfig();
  const body = new URLSearchParams();

  body.set("client_id", appId);
  body.set("client_secret", appSecret);
  body.set("grant_type", "authorization_code");
  body.set("redirect_uri", redirectUri);
  body.set("code", code);

  const response = await fetch("https://graph.threads.net/oauth/access_token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
    cache: "no-store",
  });

  return parseResponse<ShortLivedTokenResponse>(response);
}

export async function exchangeForLongLivedToken(shortLivedToken: string) {
  const { appSecret } = getThreadsConfig();
  const url = new URL("https://graph.threads.net/access_token");

  url.searchParams.set("grant_type", "th_exchange_token");
  url.searchParams.set("client_secret", appSecret);
  url.searchParams.set("access_token", shortLivedToken);

  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
  });

  return parseResponse<LongLivedTokenResponse>(response);
}

export async function refreshLongLivedToken(accessToken: string) {
  const url = new URL("https://graph.threads.net/refresh_access_token");

  url.searchParams.set("grant_type", "th_refresh_token");
  url.searchParams.set("access_token", accessToken);

  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
  });

  return parseResponse<LongLivedTokenResponse>(response);
}

export async function getThreadsMe(accessToken: string) {
  const url = new URL("https://graph.threads.net/v1.0/me");

  url.searchParams.set("fields", "id,username,name");
  url.searchParams.set("access_token", accessToken);

  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
  });

  return parseResponse<ThreadsMeResponse>(response);
}

export async function listThreads(params: ListThreadsParams) {
  const url = new URL("https://graph.threads.net/v1.0/me/threads");
  const fields =
    "id,text,media_type,timestamp,permalink,is_quote_post,quoted_post,reposted_post,is_reply,replied_to,has_replies,reply_audience";

  url.searchParams.set("fields", fields);
  url.searchParams.set("limit", String(params.limit));
  url.searchParams.set("access_token", params.accessToken);

  if (params.after) {
    url.searchParams.set("after", params.after);
  }

  if (params.since) {
    url.searchParams.set("since", params.since);
  }

  if (params.until) {
    url.searchParams.set("until", params.until);
  }

  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
  });

  return parseResponse<ThreadsListResponse>(response);
}

export async function listThreadsReplies(params: ListThreadsParams) {
  const url = new URL("https://graph.threads.net/v1.0/me/replies");
  const fields =
    "id,text,media_type,timestamp,permalink,is_quote_post,quoted_post,reposted_post,is_reply,replied_to,has_replies,reply_audience";

  url.searchParams.set("fields", fields);
  url.searchParams.set("limit", String(params.limit));
  url.searchParams.set("access_token", params.accessToken);

  if (params.after) {
    url.searchParams.set("after", params.after);
  }

  if (params.since) {
    url.searchParams.set("since", params.since);
  }

  if (params.until) {
    url.searchParams.set("until", params.until);
  }

  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
  });

  return parseResponse<ThreadsListResponse>(response);
}

export async function deleteThreadPost(params: DeleteThreadPostParams) {
  const url = new URL(`https://graph.threads.net/v1.0/${params.postId}`);
  url.searchParams.set("access_token", params.accessToken);

  const response = await fetch(url, {
    method: "DELETE",
    cache: "no-store",
  });

  return parseResponse<ThreadsDeleteResponse>(response);
}

export async function getDeleteQuotaStatus(accessToken: string, threadsUserId: string) {
  const url = new URL(`https://graph.threads.net/v1.0/${threadsUserId}/threads_publishing_limit`);
  url.searchParams.set("fields", "delete_quota_usage,delete_config");
  url.searchParams.set("access_token", accessToken);

  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
  });

  const payload = await parseResponse<ThreadsPublishingLimitResponse>(response);
  const first = payload.data?.[0];
  const usage = first?.delete_quota_usage ?? 0;
  const total = first?.delete_config?.quota_total ?? 100;
  const duration = first?.delete_config?.quota_duration ?? 86400;

  return {
    usage,
    total,
    duration,
    remaining: Math.max(0, total - usage),
  };
}
