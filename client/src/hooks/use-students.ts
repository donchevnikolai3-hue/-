import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertStudent } from "@shared/routes";
import { parseWithLogging } from "../lib/utils";

export function useStudents(classId?: number) {
  return useQuery({
    queryKey: [api.students.list.path, classId],
    queryFn: async () => {
      const url = classId ? `${api.students.list.path}?classId=${classId}` : api.students.list.path;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch students");
      const data = await res.json();
      return parseWithLogging(api.students.list.responses[200], data, "students.list");
    },
  });
}

export function useStudent(id: number) {
  return useQuery({
    queryKey: [api.students.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.students.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch student");
      const data = await res.json();
      return parseWithLogging(api.students.get.responses[200], data, "students.get");
    },
    enabled: !!id,
  });
}

export function useCreateStudent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertStudent) => {
      const validated = api.students.create.input.parse(data);
      const res = await fetch(api.students.create.path, {
        method: api.students.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create student");
      const json = await res.json();
      return parseWithLogging(api.students.create.responses[201], json, "students.create");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.students.list.path] }),
  });
}
