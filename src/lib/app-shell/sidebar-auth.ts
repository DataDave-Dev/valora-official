import type { NavPlan } from "./sidebar-navigation";
import { PLAN_RANK } from "./sidebar-navigation";

export type SidebarAuth = {
  hasPermission: (permission: string) => boolean;
  hasPlan: (plan: NavPlan) => boolean;
};

export function defaultSidebarAuth(): SidebarAuth {
  return {
    hasPermission: () => true,
    hasPlan: () => true,
  };
}

export function createSidebarAuth(input: {
  permissions?: ReadonlyArray<string>;
  plan?: NavPlan | null;
}): SidebarAuth {
  const permissions = input.permissions ?? [];
  const userPlanRank = input.plan ? PLAN_RANK[input.plan] : PLAN_RANK.enterprise;

  return {
    hasPermission: (permission) => permissions.includes(permission),
    hasPlan: (plan) => userPlanRank >= PLAN_RANK[plan],
  };
}
