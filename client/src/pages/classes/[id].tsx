import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useStudents, useCreateStudent } from "@/hooks/use-students";
import { useClasses } from "@/hooks/use-classes";
import { Button, Card, Dialog, Input, Badge } from "@/components/ui/core";
import { Plus, Search, User, ArrowLeft, HeartPulse } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ClassDetails() {
  const [, params] = useRoute("/classes/:id");
  const classId = params?.id ? parseInt(params.id) : undefined;
  
  const { data: classes } = useClasses();
  const currentClass = classes?.find(c => c.id === classId);
  
  const { data: students, isLoading } = useStudents(classId);
  const createStudentMutation = useCreateStudent();
  const { toast } = useToast();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formData, setFormData] = useState({ firstName: "", lastName: "", number: "", isSen: false });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classId || !formData.firstName || !formData.lastName || !formData.number) return;
    
    try {
      await createStudentMutation.mutateAsync({
        firstName: formData.firstName,
        lastName: formData.lastName,
        number: parseInt(formData.number),
        classId: classId,
        isSen: formData.isSen
      });
      setFormData({ firstName: "", lastName: "", number: "", isSen: false });
      setIsAddOpen(false);
      toast({ title: "Успех", description: "Ученикът е добавен успешно." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  if (!classId) return <div>Невалиден клас</div>;
  if (isLoading) return <div className="p-8 text-center text-slate-500">Зареждане на учениците...</div>;

  return (
    <div className="space-y-6">
      <Link href="/" className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-primary transition-colors">
        <ArrowLeft className="w-4 h-4 mr-1" /> Назад към всички класове
      </Link>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            Клас {currentClass?.name || '...'}
          </h1>
          <p className="text-slate-500 mt-1">Списък с ученици и бърз достъп до техните профили.</p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} className="gap-2 shadow-md">
          <Plus className="w-4 h-4" /> Добави ученик
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div className="relative max-w-sm w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input className="pl-9 bg-white" placeholder="Търсене на ученик..." />
          </div>
          <div className="text-sm text-slate-500 font-medium">Общо: {students?.length || 0} ученици</div>
        </div>

        {students?.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            Няма ученици в този клас.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">№</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Име и Фамилия</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Статус</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students?.sort((a,b) => a.number - b.number).map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="p-4 font-bold text-slate-400 w-16">{student.number}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold shadow-inner">
                          {student.firstName[0]}{student.lastName[0]}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{student.firstName} {student.lastName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      {student.isSen && (
                        <Badge variant="info" className="gap-1 bg-purple-100 text-purple-700">
                          <HeartPulse className="w-3 h-3" /> СОП
                        </Badge>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      <Link href={`/students/${student.id}`}>
                        <Button variant="secondary" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity">
                          Отвори профил
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Dialog isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Добавяне на ученик">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Име</label>
              <Input 
                required
                value={formData.firstName}
                onChange={(e) => setFormData({...formData, firstName: e.target.value})}
                placeholder="Иван"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Фамилия</label>
              <Input 
                required
                value={formData.lastName}
                onChange={(e) => setFormData({...formData, lastName: e.target.value})}
                placeholder="Иванов"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Номер в клас</label>
            <Input 
              required
              type="number"
              min="1"
              value={formData.number}
              onChange={(e) => setFormData({...formData, number: e.target.value})}
              placeholder="12"
            />
          </div>
          
          <div className="pt-2 pb-2">
            <label className="flex items-center gap-3 p-4 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
              <input 
                type="checkbox" 
                className="w-5 h-5 rounded text-primary focus:ring-primary accent-primary"
                checked={formData.isSen}
                onChange={(e) => setFormData({...formData, isSen: e.target.checked})}
              />
              <div>
                <p className="font-semibold text-slate-800">Ученик със СОП</p>
                <p className="text-xs text-slate-500">Специални образователни потребности</p>
              </div>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" type="button" onClick={() => setIsAddOpen(false)}>Отказ</Button>
            <Button type="submit" isLoading={createStudentMutation.isPending}>Добави</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
