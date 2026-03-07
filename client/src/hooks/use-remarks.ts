import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertRemark } from "@shared/routes";
import { parseWithLogging } from "../lib/utils";

export function useRemarks(studentId?: number) {
  return useQuery({
    queryKey: [api.remarks.list.path, studentId],
    queryFn: async () => {
      const url = studentId ? `${api.remarks.list.path}?studentId=${studentId}` : api.remarks.list.path;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch remarks");
      const data = await res.json();
      return parseWithLogging(api.remarks.list.responses[200], data, "remarks.list");
    },
    enabled: studentId !== undefined,
  });
}

export function useCreateRemark() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertRemark) => {
      const validated = api.remarks.create.input.parse(data);
      const res = await fetch(api.remarks.create.path, {
        method: api.remarks.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create remark");
      const json = await res.json();
      return parseWithLogging(api.remarks.create.responses[201], json, "remarks.create");
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.remarks.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.remarks.list.path, variables.studentId] });
    },
  });
}
