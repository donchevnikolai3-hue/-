import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertTest } from "@shared/routes";
import { parseWithLogging } from "../lib/utils";

export function useTests() {
  return useQuery({
    queryKey: [api.tests.list.path],
    queryFn: async () => {
      const res = await fetch(api.tests.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch tests");
      const data = await res.json();
      return parseWithLogging(api.tests.list.responses[200], data, "tests.list");
    },
  });
}

export function useCreateTest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertTest) => {
      const validated = api.tests.create.input.parse(data);
      const res = await fetch(api.tests.create.path, {
        method: api.tests.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create test");
      const json = await res.json();
      return parseWithLogging(api.tests.create.responses[201], json, "tests.create");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.tests.list.path] }),
  });
}
