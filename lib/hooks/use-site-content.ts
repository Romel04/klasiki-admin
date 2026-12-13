import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSiteContent, saveSiteSection } from "@/lib/api/site-content";
import type { SiteContent, SiteSection } from "@/types/site-content";

export function useSiteContent() {
  return useQuery({ queryKey: ["site-content"], queryFn: getSiteContent });
}

export function useSaveSiteSection<K extends SiteSection>(section: K) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (value: SiteContent[K]) => saveSiteSection(section, value),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["site-content"] }),
  });
}