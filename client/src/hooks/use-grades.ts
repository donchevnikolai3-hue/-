import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertGrade } from "@shared/routes";

export function useGrades(studentId?: number, subjectId?: number) {
  return useQuery({
    queryKey: [api.grades.list.path, studentId, subjectId],
    queryFn: async () => {
      const url = new URL(api.grades.list.path, window.location.origin);
      if (studentId) url.searchParams.append("studentId", studentId.toString());
      if (subjectId) url.searchParams.append("subjectId", subjectId.toString());
      
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error("Грешка при зареждане на оценките.");
      return api.grades.list.responses[200].parse(await res.json());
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
      if (!res.ok) throw new Error("Грешка при добавяне на оценка.");
      return api.grades.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.grades.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.students.list.path] });
    },
  });
}
