import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertTheme } from "@shared/routes";

export function useThemes(classId?: number, subjectId?: number) {
  return useQuery({
    queryKey: [api.themes.list.path, classId, subjectId],
    queryFn: async () => {
      const url = new URL(api.themes.list.path, window.location.origin);
      if (classId) url.searchParams.append("classId", classId.toString());
      if (subjectId) url.searchParams.append("subjectId", subjectId.toString());
      
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error("Грешка при зареждане на темите.");
      return api.themes.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateTheme() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertTheme) => {
      const res = await fetch(api.themes.create.path, {
        method: api.themes.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Грешка при добавяне на тема.");
      return api.themes.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.themes.list.path] });
    },
  });
}
