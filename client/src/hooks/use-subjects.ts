import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";

export function useSubjects() {
  return useQuery({
    queryKey: [api.subjects.list.path],
    queryFn: async () => {
      const res = await fetch(api.subjects.list.path, { credentials: "include" });
      if (!res.ok) throw new Error('Failed to fetch subjects');
      const data = await res.json();
      return api.subjects.list.responses[200].parse(data);
    },
  });
}
