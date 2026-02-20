function parseScopes(rawScopes: string | undefined) {
  if (!rawScopes) {
    return ["threads_basic"];
  }

  return rawScopes
    .split(",")
    .map((scope) => scope.trim())
    .filter(Boolean);
}

export function getThreadsConfig() {
  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  const redirectUri = process.env.META_REDIRECT_URI;
  const scopes = parseScopes(process.env.META_THREADS_SCOPES);

  if (!appId) {
    throw new Error("Missing env var: META_APP_ID");
  }

  if (!appSecret) {
    throw new Error("Missing env var: META_APP_SECRET");
  }

  if (!redirectUri) {
    throw new Error("Missing env var: META_REDIRECT_URI");
  }

  return {
    appId,
    appSecret,
    redirectUri,
    scopes,
  };
}

