import { useState } from "react";
import { Link } from "wouter";
import { useClasses, useCreateClass } from "@/hooks/use-classes";
import { Button, Dialog, Input } from "@/components/ui/core";
import { Plus, GraduationCap, ChevronRight, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Dashboard() {
  const { data: classes, isLoading } = useClasses();
  const createClassMutation = useCreateClass();
  const { toast } = useToast();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newClassName, setNewClassName] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    try {
      await createClassMutation.mutateAsync({ name: newClassName });
      setNewClassName("");
      setIsAddOpen(false);
      toast({ title: "Успех", description: "Класът е създаден успешно." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  if (isLoading)
    return (
      <div className="flex items-center justify-center h-48 text-gray-500 text-sm">
        Зареждане...
      </div>
    );

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#1a3a6a]">Информационно табло</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Добре дошли в електронния дневник на НЕИСПУО
          </p>
        </div>
        <button
          onClick={() => setIsAddOpen(true)}
          data-testid="button-add-class"
          className="flex items-center gap-1.5 px-4 py-2 bg-[#1a3a6a] text-white text-sm font-medium rounded hover:bg-[#162f57] transition-colors"
        >
          <Plus className="w-4 h-4" />
          Нов клас
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Класове", value: classes?.length ?? 0, color: "bg-blue-50 text-[#1a3a6a]" },
          { label: "Учебна година", value: `${new Date().getFullYear() - 1}/${new Date().getFullYear()}`, color: "bg-green-50 text-green-700" },
          { label: "Предмет", value: "Математика", color: "bg-amber-50 text-amber-700" },
          { label: "Система", value: "НЕИСПУО", color: "bg-purple-50 text-purple-700" },
        ].map((s) => (
          <div key={s.label} className={`rounded-lg p-4 ${s.color} bg-opacity-60`}>
            <p className="text-xs font-medium opacity-70 uppercase tracking-wide">{s.label}</p>
            <p className="text-lg font-bold mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Classes section */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Users className="w-4 h-4 text-gray-400" />
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
            Моите дневници
          </h2>
        </div>

        {classes?.length === 0 ? (
          <div className="bg-white rounded-lg border border-dashed border-gray-300 p-12 text-center">
            <GraduationCap className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 text-sm mb-4">Няма добавени класове</p>
            <button
              onClick={() => setIsAddOpen(true)}
              className="px-4 py-2 bg-[#1a3a6a] text-white text-sm rounded hover:bg-[#162f57] transition-colors"
            >
              Добави клас
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
            {classes?.map((cls) => (
              <Link
                key={cls.id}
                href={`/classes/${cls.id}`}
                data-testid={`link-class-${cls.id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-blue-50 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-blue-100 flex items-center justify-center">
                    <GraduationCap className="w-4 h-4 text-[#1a3a6a]" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800 group-hover:text-[#1a3a6a] transition-colors">
                      {cls.name}
                    </p>
                    <p className="text-xs text-gray-400">Математика · Дневник</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-[#1a3a6a] transition-colors" />
              </Link>
            ))}
          </div>
        )}
      </div>

      <Dialog isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Добавяне на клас">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">Наименование (напр. 10 А)</label>
            <Input
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              placeholder="Въведете наименование..."
              autoFocus
              data-testid="input-class-name"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
            <Button variant="ghost" type="button" onClick={() => setIsAddOpen(false)}>
              Отказ
            </Button>
            <Button type="submit" isLoading={createClassMutation.isPending}>
              Запази
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
