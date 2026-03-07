import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertGrade } from "@shared/routes";
import { parseWithLogging } from "../lib/utils";

export function useGrades(studentId?: number) {
  return useQuery({
    queryKey: [api.grades.list.path, studentId],
    queryFn: async () => {
      const url = studentId ? `${api.grades.list.path}?studentId=${studentId}` : api.grades.list.path;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch grades");
      const data = await res.json();
      return parseWithLogging(api.grades.list.responses[200], data, "grades.list");
    },
    enabled: studentId !== undefined,
  });
}

export function useCreateGrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertGrade) => {
      const validated = api.grades.create.input.parse(data);
      const res = await fetch(api.grades.create.path, {
        method: api.grades.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create grade");
      const json = await res.json();
      return parseWithLogging(api.grades.create.responses[201], json, "grades.create");
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.grades.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.grades.list.path, variables.studentId] });
    },
  });
}
