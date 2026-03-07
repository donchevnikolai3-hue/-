import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertGrade } from "@shared/routes";

export function useGrades(studentId?: number) {
  return useQuery({
    queryKey: [api.grades.list.path, studentId],
    queryFn: async () => {
      const url = new URL(api.grades.list.path, window.location.origin);
      if (studentId) url.searchParams.append("studentId", studentId.toString());
      
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error('Failed to fetch grades');
      const data = await res.json();
      return api.grades.list.responses[200].parse(data);
    },
  });
}

export function useCreateGrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertGrade) => {
      const res = await fetch(api.grades.create.path, {
        method: api.grades.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) {
        if (res.status === 400) throw new Error("Validation failed");
        throw new Error('Failed to create grade');
      }
      return api.grades.create.responses[201].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.grades.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.grades.list.path, data.studentId] });
    },
  });
}
