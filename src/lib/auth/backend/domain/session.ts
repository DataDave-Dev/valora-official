export type SessionDestination = "/wizard" | "/dashboard" | "/registro";

export type SessionInfo = {
  user: {
    id: string;
    email: string;
    emailVerified: boolean;
    firstAccess: boolean;
    preferencesCompleted: boolean;
    preferencesSkipped: boolean;
  };
  destination: SessionDestination;
};

export function resolveDestination(input: {
  firstAccess: boolean;
  preferencesCompleted: boolean;
  preferencesSkipped: boolean;
}): SessionDestination {
  if (input.firstAccess) {
    if (!input.preferencesCompleted && !input.preferencesSkipped) {
      return "/registro";
    }
    return "/wizard";
  }
  return "/dashboard";
}

export function toSessionInfo(user: {
  id: string;
  email: string;
  emailVerified: boolean;
  firstAccess: boolean | null | undefined;
  preferencesCompletedAt?: Date | null | undefined;
  preferencesSkippedAt?: Date | null | undefined;
}): SessionInfo {
  const preferencesCompleted = user.preferencesCompletedAt != null;
  const preferencesSkipped = user.preferencesSkippedAt != null;
  const firstAccess = user.firstAccess ?? true;
  return {
    user: {
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
      firstAccess,
      preferencesCompleted,
      preferencesSkipped,
    },
    destination: resolveDestination({
      firstAccess,
      preferencesCompleted,
      preferencesSkipped,
    }),
  };
}
