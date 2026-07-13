import { headers } from "next/headers";
import { auth } from "../better-auth";
import { toSessionInfo, type SessionInfo } from "../domain/session";

export type SessionHeaders = {
  setCookies: string[];
};

export type SessionWithHeaders = {
  session: SessionInfo;
  headers: SessionHeaders;
};

export async function getCurrentSession(): Promise<SessionInfo | null> {
  const hdrs = await headers();
  const result = await auth.api.getSession({ headers: hdrs });
  if (!result) return null;
  return toSessionInfo(result.user);
}

export async function refreshSession(): Promise<SessionWithHeaders | null> {
  const hdrs = await headers();
  const result = await auth.api.getSession({
    headers: hdrs,
    query: { disableCookieCache: true },
    returnHeaders: true,
  });

  const response = result.response;
  if (!response) return null;

  const setCookies = extractSetCookies(result.headers);
  return {
    session: toSessionInfo(response.user),
    headers: { setCookies },
  };
}

function extractSetCookies(headers: Headers): string[] {
  const values: string[] = [];
  headers.forEach((value, key) => {
    if (key.toLowerCase() === "set-cookie") {
      values.push(value);
    }
  });
  return values;
}
