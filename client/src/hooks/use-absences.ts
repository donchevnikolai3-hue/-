import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertAbsence } from "@shared/routes";

export function useAbsences(studentId?: number) {
  return useQuery({
    queryKey: [api.absences.list.path, studentId],
    queryFn: async () => {
      const url = new URL(api.absences.list.path, window.location.origin);
      if (studentId) url.searchParams.append("studentId", studentId.toString());
      
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error('Failed to fetch absences');
      const data = await res.json();
      return api.absences.list.responses[200].parse(data);
    },
  });
}

export function useCreateAbsence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertAbsence) => {
      const res = await fetch(api.absences.create.path, {
        method: api.absences.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error('Failed to create absence');
      return api.absences.create.responses[201].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.absences.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.absences.list.path, data.studentId] });
    },
  });
}

export function useExcuseAbsence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, studentId }: { id: number, studentId: number }) => {
      const url = buildUrl(api.absences.update.path, { id });
      const res = await fetch(url, {
        method: api.absences.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isExcused: true }),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error('Failed to update absence');
      return api.absences.update.responses[200].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.absences.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.absences.list.path, variables.studentId] });
    },
  });
}
