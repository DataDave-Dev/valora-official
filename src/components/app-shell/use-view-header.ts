"use client";

import { useLayoutEffect } from "react";
import {
  setAppShellHeaderConfig,
  type AppShellHeaderConfig,
} from "./app-shell-header-store";

export function useViewHeader(config: AppShellHeaderConfig) {
  useLayoutEffect(() => {
    setAppShellHeaderConfig(config);
    return () => {
      setAppShellHeaderConfig(null);
    };
  }, [config]);
}
