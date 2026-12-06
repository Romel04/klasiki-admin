import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getReviews, approveReview, deleteReview } from "@/lib/api/reviews";

export function useReviews() {
  return useQuery({ queryKey: ["reviews"], queryFn: getReviews });
}

export function useApproveReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: approveReview,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["reviews"] }),
  });
}

export function useDeleteReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteReview,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["reviews"] }),
  });
}