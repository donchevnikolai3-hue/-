import { useState } from "react";
import { Link } from "wouter";
import { useClasses, useCreateClass } from "@/hooks/use-classes";
import { Button, Card, Dialog, Input } from "@/components/ui/core";
import { Users, Plus, BookOpen, ChevronRight } from "lucide-react";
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

  if (isLoading) return <div className="p-8 text-center text-slate-500 font-medium">Зареждане на класовете...</div>;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Моите класове</h1>
          <p className="text-slate-500 mt-1">Изберете клас, за да прегледате или нанесете оценки, отсъствия и забележки.</p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} className="gap-2 shadow-lg shadow-primary/20 hover:-translate-y-0.5 transition-transform">
          <Plus className="w-4 h-4" /> Създай нов клас
        </Button>
      </div>

      {classes?.length === 0 ? (
        <Card className="p-12 text-center border-dashed border-2 border-slate-200 bg-transparent">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-400">
            <BookOpen className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-700 mb-2">Няма добавени класове</h3>
          <p className="text-slate-500 mb-6">Започнете като създадете първия си клас.</p>
          <Button onClick={() => setIsAddOpen(true)}>Създай клас</Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {classes?.map((cls) => (
            <Link key={cls.id} href={`/classes/${cls.id}`} className="block group">
              <Card className="p-6 h-full card-hover bg-white border border-slate-100 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full -mr-10 -mt-10 transition-transform group-hover:scale-110" />
                <div className="flex items-center justify-between mb-4 relative">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                  <div className="bg-slate-100 text-slate-600 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 group-hover:bg-primary group-hover:text-white transition-colors">
                    Влез <ChevronRight className="w-3 h-3" />
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-slate-800 relative">{cls.name}</h3>
                <p className="text-slate-500 text-sm mt-1">Кликнете за списък с ученици</p>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Dialog isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Създаване на клас">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Име на класа (напр. 10 А)</label>
            <Input 
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              placeholder="Въведете име..."
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" type="button" onClick={() => setIsAddOpen(false)}>Отказ</Button>
            <Button type="submit" isLoading={createClassMutation.isPending}>Запази</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
