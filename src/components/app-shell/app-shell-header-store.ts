export type AppShellHeaderCta =
  | { label: string; href: string }
  | { label: string; onClick: () => void };

export type AppShellHeaderConfig = {
  title: string;
  cta?: AppShellHeaderCta;
};

type Listener = () => void;

let currentConfig: AppShellHeaderConfig | null = null;
const listeners = new Set<Listener>();

export function setAppShellHeaderConfig(config: AppShellHeaderConfig | null) {
  if (sameConfig(currentConfig, config)) return;
  currentConfig = config;
  for (const listener of listeners) listener();
}

export function getAppShellHeaderConfig(): AppShellHeaderConfig | null {
  return currentConfig;
}

export function subscribeAppShellHeaderConfig(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function sameConfig(
  a: AppShellHeaderConfig | null,
  b: AppShellHeaderConfig | null,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.title !== b.title) return false;
  return sameCta(a.cta, b.cta);
}

function sameCta(
  a: AppShellHeaderCta | undefined,
  b: AppShellHeaderCta | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.label !== b.label) return false;
  if ("href" in a && "href" in b) return a.href === b.href;
  if ("onClick" in a && "onClick" in b) return a.onClick === b.onClick;
  return false;
}
