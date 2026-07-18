export type SessionDestination = "/wizard" | "/dashboard" | "/registro";

export type SessionWizardState = {
  reentryFlag: boolean;
  currentStep: string;
  completedSteps: ReadonlyArray<string>;
  finishedAt: Date | null;
  skippedAt: Date | null;
};

export type SessionInfo = {
  user: {
    id: string;
    email: string;
    emailVerified: boolean;
    image: string | null;
    firstAccess: boolean;
    preferencesCompleted: boolean;
    preferencesSkipped: boolean;
    baseCountry: string | null;
    baseCurrency: string | null;
  };
  wizard: SessionWizardState;
  destination: SessionDestination;
};

export function resolveDestination(input: {
  firstAccess: boolean;
  preferencesCompleted: boolean;
  preferencesSkipped: boolean;
  wizardReentryFlag: boolean;
}): SessionDestination {
  if (input.firstAccess) {
    if (!input.preferencesCompleted && !input.preferencesSkipped) {
      return "/registro";
    }
    if (input.wizardReentryFlag) {
      return "/wizard";
    }
    return "/dashboard";
  }
  if (input.wizardReentryFlag) {
    return "/wizard";
  }
  return "/dashboard";
}

export function toSessionInfo(user: {
  id: string;
  email: string;
  emailVerified: boolean;
  image?: string | null | undefined;
  firstAccess: boolean | null | undefined;
  preferencesCompletedAt?: Date | null | undefined;
  preferencesSkippedAt?: Date | null | undefined;
  baseCountry?: string | null | undefined;
  baseCurrency?: string | null | undefined;
  wizard: SessionWizardState;
}): SessionInfo {
  const preferencesCompleted = user.preferencesCompletedAt != null;
  const preferencesSkipped = user.preferencesSkippedAt != null;
  const firstAccess = user.firstAccess ?? true;
  return {
    user: {
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
      image: user.image ?? null,
      firstAccess,
      preferencesCompleted,
      preferencesSkipped,
      baseCountry: user.baseCountry ?? null,
      baseCurrency: user.baseCurrency ?? null,
    },
    wizard: user.wizard,
    destination: resolveDestination({
      firstAccess,
      preferencesCompleted,
      preferencesSkipped,
      wizardReentryFlag: user.wizard.reentryFlag,
    }),
  };
}
