import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertRemark } from "@shared/routes";

export function useRemarks(studentId?: number) {
  return useQuery({
    queryKey: [api.remarks.list.path, studentId],
    queryFn: async () => {
      const url = new URL(api.remarks.list.path, window.location.origin);
      if (studentId) url.searchParams.append("studentId", studentId.toString());
      
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error('Failed to fetch remarks');
      const data = await res.json();
      return api.remarks.list.responses[200].parse(data);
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
      
      if (!res.ok) throw new Error('Failed to create remark');
      return api.remarks.create.responses[201].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.remarks.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.remarks.list.path, data.studentId] });
    },
  });
}
