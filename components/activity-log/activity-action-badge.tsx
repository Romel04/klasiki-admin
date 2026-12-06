import { Badge } from "@/components/ui/badge";
import { actionTone, humanizeAction } from "@/types/activity-log";

export function ActivityActionBadge({ action }: { action: string }) {
  return <Badge variant={actionTone(action)}>{humanizeAction(action)}</Badge>;
}