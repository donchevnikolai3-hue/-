import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertTest } from "@shared/routes";
import { z } from "zod";

export function useTests() {
  return useQuery({
    queryKey: [api.tests.list.path],
    queryFn: async () => {
      const res = await fetch(api.tests.list.path, { credentials: "include" });
      if (!res.ok) throw new Error('Failed to fetch tests');
      const data = await res.json();
      
      // Coerce dates from JSON
      const schema = z.array(api.tests.list.responses[200].element.extend({
        date: z.coerce.date()
      }));
      
      return schema.parse(data);
    },
  });
}

export function useCreateTest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertTest) => {
      const res = await fetch(api.tests.create.path, {
        method: api.tests.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error('Failed to create test');
      
      const schema = api.tests.create.responses[201].extend({
        date: z.coerce.date()
      });
      
      return schema.parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.tests.list.path] });
    },
  });
}
