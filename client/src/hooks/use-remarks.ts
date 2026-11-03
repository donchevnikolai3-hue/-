import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertRemark } from "@shared/routes";

export function useRemarks(studentId?: number, subjectId?: number) {
  return useQuery({
    queryKey: [api.remarks.list.path, studentId, subjectId],
    queryFn: async () => {
      const url = new URL(api.remarks.list.path, window.location.origin);
      if (studentId) url.searchParams.append("studentId", studentId.toString());
      if (subjectId) url.searchParams.append("subjectId", subjectId.toString());
      
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error("Грешка при зареждане на забележките.");
      return api.remarks.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateRemark() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertRemark) => {
      const res = await fetch(api.remarks.create.path, {
        method: api.remarks.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Грешка при добавяне на забележка.");
      return api.remarks.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.remarks.list.path] });
    },
  });
}
