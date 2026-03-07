import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertClass } from "@shared/routes";
import { parseWithLogging } from "../lib/utils";

export function useClasses() {
  return useQuery({
    queryKey: [api.classes.list.path],
    queryFn: async () => {
      const res = await fetch(api.classes.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch classes");
      const data = await res.json();
      return parseWithLogging(api.classes.list.responses[200], data, "classes.list");
    },
  });
}

export function useCreateClass() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertClass) => {
      const validated = api.classes.create.input.parse(data);
      const res = await fetch(api.classes.create.path, {
        method: api.classes.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create class");
      const json = await res.json();
      return parseWithLogging(api.classes.create.responses[201], json, "classes.create");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.classes.list.path] }),
  });
}
