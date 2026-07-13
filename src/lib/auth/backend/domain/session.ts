export type SessionDestination = "/wizard" | "/dashboard";

export type SessionInfo = {
  user: {
    id: string;
    email: string;
    emailVerified: boolean;
    firstAccess: boolean;
  };
  destination: SessionDestination;
};

export function resolveDestination(firstAccess: boolean): SessionDestination {
  return firstAccess ? "/wizard" : "/dashboard";
}

export function toSessionInfo(user: {
  id: string;
  email: string;
  emailVerified: boolean;
  firstAccess: boolean | null | undefined;
}): SessionInfo {
  return {
    user: {
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
      firstAccess: user.firstAccess ?? true,
    },
    destination: resolveDestination(user.firstAccess ?? true),
  };
}
