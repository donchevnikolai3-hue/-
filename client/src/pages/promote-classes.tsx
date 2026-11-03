import { useMemo, useState } from "react";
import { ArrowUp, GraduationCap } from "lucide-react";
import { Button, Dialog } from "@/components/ui/core";
import { useClasses, usePromoteClass } from "@/hooks/use-classes";
import { useStudents } from "@/hooks/use-students";
import { useToast } from "@/hooks/use-toast";

function nextClassName(name: string) {
  const match = /^(\d+)(.*)$/.exec(name.trim());
  return match ? `${Number(match[1]) + 1}${match[2]}` : null;
}

export default function PromoteClassesPage() {
  const { data: classes = [], isLoading } = useClasses();
  const { data: students = [] } = useStudents();
  const promoteMutation = usePromoteClass();
  const { toast } = useToast();
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const promotableClasses = classes.filter((item) => !item.isSupport && nextClassName(item.name) !== null);
  const selectedClasses = useMemo(
    () => promotableClasses.filter((item) => selectedIds.includes(item.id)),
    [promotableClasses, selectedIds],
  );

  const toggleClass = (id: number) => {
    setSelectedIds((current) => current.includes(id)
      ? current.filter((selectedId) => selectedId !== id)
      : [...current, id]);
  };

  const toggleAll = () => {
    setSelectedIds((current) =>
      current.length === promotableClasses.length
        ? []
        : promotableClasses.map((item) => item.id),
    );
  };

  const promoteSelected = async () => {
    const results = await Promise.allSettled(selectedClasses.map((item) => promoteMutation.mutateAsync(item.id)));
    const succeeded = results.filter((result) => result.status === "fulfilled").length;
    const failed = results.length - succeeded;
    setSelectedIds([]);
    setConfirmOpen(false);
    if (failed === 0) {
      toast({ title: "Класовете са повишени", description: `Обновени класове: ${succeeded}.` });
    } else {
      toast({
        title: "Частично повишаване",
        description: `Успешно: ${succeeded}. Неуспешно: ${failed}.`,
        variant: "destructive",
      });
    }
  };

  if (isLoading) return <div className="p-8 text-center text-sm text-gray-500">Зареждане на класовете...</div>;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#1a3a6a]">Повишаване на клас</h1>
          <p className="mt-1 text-sm text-gray-500">
            Отбележи класовете, които преминават с една учебна година напред. Учениците и записите им остават в същия дневник.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" type="button" onClick={toggleAll} disabled={promotableClasses.length === 0}>
            {selectedIds.length === promotableClasses.length ? "Изчисти избора" : "Избери всички"}
          </Button>
          <Button type="button" onClick={() => setConfirmOpen(true)} disabled={selectedClasses.length === 0}>
            <ArrowUp className="mr-1.5 h-4 w-4" />
            Повиши избраните ({selectedClasses.length})
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <div className="grid grid-cols-[40px_1fr_1fr_90px] gap-2 border-b bg-gray-50 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
          <span></span><span>Текущ клас</span><span>След повишаване</span><span className="text-right">Ученици</span>
        </div>
        {classes.map((cls) => {
          const promotedName = nextClassName(cls.name);
          const disabled = cls.isSupport || !promotedName;
          const count = students.filter((student) => student.classId === cls.id).length;
          return (
            <label
              key={cls.id}
              className={`grid grid-cols-[40px_1fr_1fr_90px] items-center gap-2 border-b border-gray-100 px-4 py-3 last:border-b-0 ${
                disabled ? "cursor-not-allowed bg-gray-50/60 text-gray-400" : "cursor-pointer hover:bg-blue-50/50"
              }`}
            >
              <input
                type="checkbox"
                checked={selectedIds.includes(cls.id)}
                disabled={disabled}
                onChange={() => toggleClass(cls.id)}
                aria-label={`Избери клас ${cls.name}`}
                className="h-4 w-4 accent-[#1a3a6a]"
              />
              <span className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                {cls.isSupport && <GraduationCap className="h-4 w-4 text-purple-500" />}
                {cls.name}
                {cls.isSupport && <span className="text-xs font-normal text-purple-600">Защитен</span>}
              </span>
              <span className="text-sm">
                {promotedName ?? (cls.isSupport ? "Не се повишава" : "Името трябва да започва с номер")}
              </span>
              <span className="text-right text-sm text-gray-500">{count}</span>
            </label>
          );
        })}
      </div>

      <Dialog isOpen={confirmOpen} onClose={() => setConfirmOpen(false)} title="Потвърди повишаването">
        <div className="space-y-4">
          <p className="text-sm text-gray-700">Ще бъдат повишени само избраните класове:</p>
          <ul className="max-h-56 space-y-1 overflow-y-auto rounded border border-gray-200 bg-gray-50 p-3 text-sm">
            {selectedClasses.map((cls) => (
              <li key={cls.id} className="flex justify-between gap-4">
                <span>{cls.name}</span><span className="font-semibold text-[#1a3a6a]">→ {nextClassName(cls.name)}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-gray-500">Ще се смени името на избрания дневник. Учениците, оценките, отсъствията, темите и разписанието се запазват.</p>
          <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
            <Button variant="ghost" type="button" onClick={() => setConfirmOpen(false)}>Отказ</Button>
            <Button type="button" isLoading={promoteMutation.isPending} onClick={promoteSelected}>
              Повиши избраните
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
