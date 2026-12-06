import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getDistricts,
  getThanas,
  createDistrict,
  updateDistrict,
  deleteDistrict,
  createThana,
  updateThana,
  deleteThana,
} from "@/lib/api/locations";

export function useDistricts() {
  return useQuery({ queryKey: ["districts"], queryFn: getDistricts });
}

export function useThanas(districtId: string) {
  return useQuery({
    queryKey: ["districts", districtId, "thanas"],
    queryFn: () => getThanas(districtId),
    enabled: !!districtId,
  });
}

export function useCreateDistrict() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createDistrict,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["districts"] }),
  });
}

export function useUpdateDistrict() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...d }: { id: string; name: string; deliveryCharge: number }) => updateDistrict(id, d),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["districts"] }),
  });
}

export function useDeleteDistrict() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteDistrict,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["districts"] }),
  });
}

export function useCreateThana(districtId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => createThana(districtId, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["districts", districtId, "thanas"] }),
  });
}

export function useUpdateThana(districtId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => updateThana(districtId, id, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["districts", districtId, "thanas"] }),
  });
}

export function useDeleteThana(districtId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteThana(districtId, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["districts", districtId, "thanas"] }),
  });
}