// Backed by GET /dashboard/activity-logs (admin). The backend records every
// admin mutation: `action` is the controller method name (e.g. "updateStatus"),
// `entity` is what was touched (e.g. "orders", "products", "users").

export interface ActivityLogEntry {
  id: string;
  actorId?: string;
  actorName: string;
  actorRole?: string;
  // Raw controller method name, e.g. "updateStatus".
  action: string;
  // Raw entity name, e.g. "orders".
  entity: string;
  entityId?: string;
  detail?: string;
  createdAt: string; // ISO timestamp
}

export interface ActivityLogFilters {
  page: number;
  limit: number;
  from?: string; // YYYY-MM-DD
  to?: string; // YYYY-MM-DD
  entity?: string;
  action?: string;
}

export interface ActivityLogPage {
  entries: ActivityLogEntry[];
  total: number;
  page: number;
  totalPages: number;
}

export type ActivityTone = "default" | "secondary" | "outline" | "destructive";

// "updateStatus" -> "Update status"
export function humanizeAction(action: string): string {
  const spaced = action.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim().toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

// Colour the badge from the verb the method name starts with.
export function actionTone(action: string): ActivityTone {
  const a = action.toLowerCase();
  if (/^(remove|delete|deactivate|revoke)/.test(a)) return "destructive";
  if (/^(create|add|signup|upload|approve|activate)/.test(a)) return "default";
  if (/^(login|logout|refresh)/.test(a)) return "outline";
  return "secondary";
}

// "orders" -> "Order", "product_reviews" -> "Product review"
export function humanizeEntity(entity: string): string {
  const base = entity.replace(/[_-]+/g, " ").trim().toLowerCase().replace(/ies$/, "y").replace(/s$/, "");
  return base.charAt(0).toUpperCase() + base.slice(1);
}