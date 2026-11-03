import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertAbsence } from "@shared/routes";

export function useAbsences(studentId?: number, subjectId?: number) {
  return useQuery({
    queryKey: [api.absences.list.path, studentId, subjectId],
    queryFn: async () => {
      const url = new URL(api.absences.list.path, window.location.origin);
      if (studentId) url.searchParams.append("studentId", studentId.toString());
      if (subjectId) url.searchParams.append("subjectId", subjectId.toString());
      
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error("Грешка при зареждане на отсъствията.");
      return api.absences.list.responses[200].parse(await res.json());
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
      if (!res.ok) throw new Error("Грешка при добавяне на отсъствие.");
      return api.absences.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.absences.list.path] });
    },
  });
}

export function useUpdateAbsence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & Partial<InsertAbsence>) => {
      const url = buildUrl(api.absences.update.path, { id });
      const res = await fetch(url, {
        method: api.absences.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Грешка при обновяване на отсъствие.");
      return api.absences.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.absences.list.path] });
    },
  });
}
