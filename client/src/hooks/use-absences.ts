import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertAbsence } from "@shared/routes";
import { parseWithLogging } from "../lib/utils";

export function useAbsences(studentId?: number) {
  return useQuery({
    queryKey: [api.absences.list.path, studentId],
    queryFn: async () => {
      const url = studentId ? `${api.absences.list.path}?studentId=${studentId}` : api.absences.list.path;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch absences");
      const data = await res.json();
      return parseWithLogging(api.absences.list.responses[200], data, "absences.list");
    },
    enabled: studentId !== undefined,
  });
}

export function useCreateAbsence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertAbsence) => {
      const validated = api.absences.create.input.parse(data);
      const res = await fetch(api.absences.create.path, {
        method: api.absences.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create absence");
      const json = await res.json();
      return parseWithLogging(api.absences.create.responses[201], json, "absences.create");
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.absences.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.absences.list.path, variables.studentId] });
    },
  });
}

export function useUpdateAbsence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & Partial<InsertAbsence>) => {
      const validated = api.absences.update.input.parse(updates);
      const url = buildUrl(api.absences.update.path, { id });
      const res = await fetch(url, {
        method: api.absences.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update absence");
      const json = await res.json();
      return parseWithLogging(api.absences.update.responses[200], json, "absences.update");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.absences.list.path] });
    },
  });
}
