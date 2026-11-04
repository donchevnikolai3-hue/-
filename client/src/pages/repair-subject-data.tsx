import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Database, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/core";

const endpoint = "/api/admin/legacy-subject-repair";

type Counts = {
  grades: number;
  absences: number;
  remarks: number;
  themes: number;
};

type RepairStatus = {
  isProduction: boolean;
  completed: boolean;
  completedAt: string | null;
  movedCounts: Counts | null;
  pendingCounts: Counts;
  expectedCounts: Counts;
};

const rows: { key: keyof Counts; label: string }[] = [
  { key: "grades", label: "Оценки" },
  { key: "absences", label: "Отсъствия" },
  { key: "remarks", label: "Отзиви" },
  { key: "themes", label: "Теми" },
];

function sameCounts(left: Counts, right: Counts) {
  return rows.every(({ key }) => left[key] === right[key]);
}

export default function RepairSubjectDataPage() {
  const queryClient = useQueryClient();
  const statusQuery = useQuery<RepairStatus>({ queryKey: [endpoint] });
  const repairMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: "MOVE_LEGACY_RECORDS_TO_MATH" }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.message ?? "Поправката не беше изпълнена.");
      }
      return result;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries();
    },
  });

  const status = statusQuery.data;
  const countsMatch = Boolean(status && sameCounts(status.pendingCounts, status.expectedCounts));
  const canRepair = Boolean(status?.isProduction && !status.completed && countsMatch && !repairMutation.isPending);

  async function runRepair() {
    const confirmed = window.confirm(
      "Ще преместя старите оценки, отсъствия, отзиви и теми от Български език и литература към Математика. Записите няма да бъдат изтрити. Да продължа?",
    );
    if (confirmed) repairMutation.mutate();
  }

  if (statusQuery.isLoading) {
    return <div className="p-8 text-center text-sm text-gray-500">Проверявам записите...</div>;
  }

  if (statusQuery.isError || !status) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-sm text-red-800">
        Не успях да заредя състоянието на поправката. Обнови страницата и опитай отново.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#1a3a6a]">Възстановяване на старите записи</h1>
        <p className="mt-1 text-sm text-gray-600">
          Връща старите математически данни към предмет „Математика“, без да изтрива записите.
        </p>
      </div>

      {!status.isProduction && (
        <div className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>Поправката е изключена в прегледа. Отвори тази страница в публикуваното приложение, за да я изпълниш.</p>
        </div>
      )}

      {status.completed ? (
        <div className="flex gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Поправката е изпълнена. Записите няма да бъдат преместени повторно.</p>
            {status.movedCounts && (
              <p className="mt-2">
                Преместени: {status.movedCounts.grades} оценки, {status.movedCounts.absences} отсъствия,{" "}
                {status.movedCounts.remarks} отзива и {status.movedCounts.themes} теми.
              </p>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
            <div className="flex items-center gap-2 border-b bg-gray-50 px-4 py-3 text-sm font-semibold text-gray-700">
              <Database className="h-4 w-4 text-[#1a3a6a]" />
              Записи, които сега са под „Български език и литература“
            </div>
            <div className="divide-y divide-gray-100">
              {rows.map(({ key, label }) => (
                <div key={key} className="flex justify-between px-4 py-3 text-sm">
                  <span className="text-gray-600">{label}</span>
                  <span className="font-semibold text-gray-900">{status.pendingCounts[key]}</span>
                </div>
              ))}
            </div>
          </div>

          {!countsMatch && (
            <div className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>
                Броят вече е различен от проверения. За безопасност поправката е блокирана, за да не засегне
                нови записи. Не променяй данни ръчно; поискай повторна проверка.
              </p>
            </div>
          )}

          {repairMutation.isError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              {repairMutation.error instanceof Error ? repairMutation.error.message : "Поправката не беше изпълнена."}
            </div>
          )}

          <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-4">
            <p className="text-sm text-gray-700">
              При изпълнение тези записи ще се свържат с предмет „Математика“. Оценките, които вече са по математика,
              няма да бъдат променяни. Поправката може да се изпълни само веднъж.
            </p>
            <Button
              type="button"
              className="mt-4"
              onClick={runRepair}
              disabled={!canRepair}
              isLoading={repairMutation.isPending}
            >
              {repairMutation.isPending && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
              Върни старите записи към математика
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
