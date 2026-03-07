import { useState } from "react";
import { format } from "date-fns";
import { bg } from "date-fns/locale";
import { useTests, useCreateTest } from "@/hooks/use-tests";
import { useSubjects } from "@/hooks/use-subjects";
import { Button, Card, Dialog, Input, Select, Badge } from "@/components/ui/core";
import { CalendarCheck, Plus, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function TestsPage() {
  const { data: tests, isLoading } = useTests();
  const { data: subjects } = useSubjects();
  const createTestMutation = useCreateTest();
  const { toast } = useToast();

  const [isOpen, setIsOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      await createTestMutation.mutateAsync({
        title: fd.get("title") as string,
        subjectId: parseInt(fd.get("subjectId") as string),
        date: new Date(fd.get("date") as string),
      });
      setIsOpen(false);
      toast({ title: "Успех", description: "Тестът е планиран." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  if (isLoading) return <div className="p-8 text-center text-slate-500">Зареждане на тестове...</div>;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">График на тестовете</h1>
          <p className="text-slate-500 mt-1">Планирани контролни и класни работи.</p>
        </div>
        <Button onClick={() => setIsOpen(true)} className="gap-2 shadow-md">
          <Plus className="w-4 h-4" /> Планирай тест
        </Button>
      </div>

      <Card className="overflow-hidden">
        {tests?.length === 0 ? (
          <div className="p-16 text-center">
            <CalendarCheck className="w-16 h-16 text-slate-200 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-700">Няма планирани тестове</h3>
            <p className="text-slate-500 mt-1">Всички предстоящи тестове ще се показват тук.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {tests?.sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map((test) => {
              const subject = subjects?.find(s => s.id === test.subjectId);
              const testDate = new Date(test.date);
              const isPast = testDate < new Date(new Date().setHours(0,0,0,0));
              
              return (
                <div key={test.id} className={`p-6 flex items-center gap-6 transition-colors hover:bg-slate-50 ${isPast ? 'opacity-60 grayscale' : ''}`}>
                  <div className="bg-primary/5 border border-primary/10 rounded-2xl w-20 h-20 flex flex-col items-center justify-center flex-shrink-0 shadow-sm">
                    <span className="text-primary font-bold text-sm uppercase">{format(testDate, "MMM", { locale: bg })}</span>
                    <span className="text-primary font-black text-2xl">{format(testDate, "dd")}</span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="text-xl font-bold text-slate-900">{test.title}</h3>
                      {isPast ? (
                        <Badge variant="default" className="bg-slate-200 text-slate-600">Минал</Badge>
                      ) : (
                        <Badge variant="info" className="bg-blue-100 text-blue-700">Предстоящ</Badge>
                      )}
                    </div>
                    <p className="text-slate-600 font-medium flex items-center gap-2">
                      <BookOpen className="w-4 h-4" /> {subject?.name}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Dialog isOpen={isOpen} onClose={() => setIsOpen(false)} title="Планиране на нов тест">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Тема / Заглавие</label>
            <Input required name="title" placeholder="напр. Входно ниво" />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Предмет</label>
            <Select required name="subjectId">
              <option value="">Изберете...</option>
              {subjects?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Дата</label>
            <Input required type="date" name="date" />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" type="button" onClick={() => setIsOpen(false)}>Отказ</Button>
            <Button type="submit" isLoading={createTestMutation.isPending}>Планирай</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

// Dummy BookOpen since it was missing in imports up there, injecting quickly for tests page
import { BookOpen } from "lucide-react";
