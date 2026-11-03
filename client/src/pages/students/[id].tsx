import { useState } from "react";
import { useRoute, Link } from "wouter";
import { format } from "date-fns";
import { bg } from "date-fns/locale";
import { useStudent } from "@/hooks/use-students";
import { useGrades, useCreateGrade } from "@/hooks/use-grades";
import { useAbsences, useCreateAbsence } from "@/hooks/use-absences";
import { useRemarks, useCreateRemark } from "@/hooks/use-remarks";
import { useSubjects } from "@/hooks/use-subjects";
import { getSession } from "@/pages/login";
import { Button, Card, Dialog, Input, Select, Textarea, Badge, cn } from "@/components/ui/core";
import { ArrowLeft, User, GraduationCap, Clock, AlertTriangle, HeartPulse, Plus, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function GradeBadge({ value }: { value: number }) {
  let colorClass = "bg-slate-100 text-slate-700";
  if (value === 6) colorClass = "bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-sm";
  else if (value === 5) colorClass = "bg-blue-100 text-blue-800 border border-blue-200 shadow-sm";
  else if (value === 4) colorClass = "bg-yellow-100 text-yellow-800 border border-yellow-200 shadow-sm";
  else if (value === 3) colorClass = "bg-orange-100 text-orange-800 border border-orange-200 shadow-sm";
  else if (value === 2) colorClass = "bg-rose-100 text-rose-800 border border-rose-200 shadow-sm";

  return (
    <span className={cn("w-10 h-10 flex items-center justify-center rounded-xl font-bold text-lg", colorClass)}>
      {value}
    </span>
  );
}

export default function StudentProfile() {
  const [, params] = useRoute("/students/:id");
  const studentId = params?.id ? parseInt(params.id) : undefined;
  const { toast } = useToast();

  const { data: student, isLoading: isStudentLoading } = useStudent(studentId as number);
  const { data: subjects } = useSubjects();
  const teacherSession = getSession();
  const allowedSubjectIds = teacherSession?.role === "teacher" && Array.isArray(teacherSession.subjectIds)
    ? teacherSession.subjectIds
    : subjects?.map((subject) => subject.id) ?? [];
  const visibleSubjects = subjects?.filter((subject) => allowedSubjectIds.includes(subject.id)) ?? [];
  
  const { data: grades } = useGrades(studentId);
  const { data: absences } = useAbsences(studentId);
  const { data: remarks } = useRemarks(studentId);

  const createGrade = useCreateGrade();
  const createAbsence = useCreateAbsence();
  const createRemark = useCreateRemark();

  const [activeTab, setActiveTab] = useState<"grades" | "absences" | "remarks">("grades");
  
  // Dialog states
  const [isGradeOpen, setIsGradeOpen] = useState(false);
  const [isAbsenceOpen, setIsAbsenceOpen] = useState(false);
  const [isRemarkOpen, setIsRemarkOpen] = useState(false);

  // Default to today for inputs
  const todayStr = new Date().toISOString().split('T')[0];

  if (!studentId) return <div>Невалиден ученик</div>;
  if (isStudentLoading) return <div className="p-8 text-center">Зареждане на профил...</div>;
  if (!student) return <div>Ученикът не е намерен</div>;

  const handleAddGrade = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const gradeType = fd.get("type") as string;
    const term = fd.get("term") as string;
    const evaluationKind = fd.get("evaluationKind") as string;
    const typedComment = (fd.get("comment") as string) || "";
    const comment = [evaluationKind, typedComment].filter(Boolean).join(" — ") || null;
    try {
      await createGrade.mutateAsync({
        studentId,
        subjectId: parseInt(fd.get("subjectId") as string),
        value: Number(fd.get("value")),
        type: gradeType,
        evaluationType: gradeType === "Годишна оценка" ? "Годишна" : term,
        comment,
        date: new Date(fd.get("date") as string),
      });
      setIsGradeOpen(false);
      toast({ title: "Успех", description: "Оценката е нанесена." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleAddAbsence = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      await createAbsence.mutateAsync({
        studentId,
        subjectId: parseInt(fd.get("subjectId") as string),
        value: fd.get("value") as string,
        date: new Date(fd.get("date") as string),
      });
      setIsAbsenceOpen(false);
      toast({ title: "Успех", description: "Отсъствието е въведено." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleAddRemark = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      await createRemark.mutateAsync({
        studentId,
        subjectId: parseInt(fd.get("subjectId") as string),
        content: fd.get("content") as string,
        kind: fd.get("kind") as "remark" | "praise",
        date: new Date(fd.get("date") as string),
      });
      setIsRemarkOpen(false);
      toast({ title: "Успех", description: "Забележката е запазена." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <Link href={`/classes/${student.classId}`} className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-primary transition-colors">
        <ArrowLeft className="w-4 h-4 mr-1" /> Назад към класа
      </Link>

      {/* Student Header Card */}
      <div className="relative bg-white rounded-3xl border border-slate-100 shadow-lg overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-blue-600 to-primary"></div>
        <div className="px-8 pb-8 pt-0 flex flex-col md:flex-row gap-6 items-start md:items-end -mt-12 relative z-10">
          <div className="w-24 h-24 rounded-2xl bg-white p-2 shadow-xl border border-slate-100 flex-shrink-0">
            <div className="w-full h-full bg-slate-100 rounded-xl flex items-center justify-center text-3xl font-bold text-slate-400">
              {student.firstName[0]}{student.lastName[0]}
            </div>
          </div>
          <div className="flex-1 pb-2">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-3xl font-bold text-slate-900">{student.firstName} {student.lastName}</h1>
              {student.isSen && (
                <Badge variant="info" className="bg-purple-100 text-purple-700 py-1 px-3 text-sm flex items-center gap-1 shadow-sm">
                  <HeartPulse className="w-4 h-4" /> СОП
                </Badge>
              )}
            </div>
            <p className="text-slate-500 font-medium text-lg flex items-center gap-2">
              <User className="w-5 h-5" /> Номер {student.number}
            </p>
          </div>
        </div>
      </div>

      {/* TABS */}
      <div className="flex gap-2 p-1 bg-slate-100 rounded-xl w-full max-w-2xl">
        <button
          onClick={() => setActiveTab("grades")}
          className={cn("flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold text-sm transition-all", activeTab === "grades" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:bg-slate-200")}
        >
          <GraduationCap className="w-5 h-5" /> Оценки
        </button>
        <button
          onClick={() => setActiveTab("absences")}
          className={cn("flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold text-sm transition-all", activeTab === "absences" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:bg-slate-200")}
        >
          <Clock className="w-5 h-5" /> Отсъствия
        </button>
        <button
          onClick={() => setActiveTab("remarks")}
          className={cn("flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold text-sm transition-all", activeTab === "remarks" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:bg-slate-200")}
        >
          <AlertTriangle className="w-5 h-5" /> Отзиви
        </button>
      </div>

      {/* CONTENT AREA */}
      <Card className="min-h-[400px]">
        {/* GRADES TAB */}
        {activeTab === "grades" && (
          <div>
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-800">Дневник с оценки</h3>
              <Button onClick={() => setIsGradeOpen(true)} className="gap-2 shadow-sm">
                <Plus className="w-4 h-4" /> Въведи оценка
              </Button>
            </div>
            <div className="p-6">
              {grades?.length === 0 ? (
                <div className="text-center text-slate-500 py-12">Няма въведени оценки.</div>
              ) : (
                <div className="space-y-4">
                  {grades?.sort((a,b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()).map(grade => {
                    const subject = subjects?.find(s => s.id === grade.subjectId);
                    return (
                      <div key={grade.id} className="flex gap-6 p-5 rounded-2xl border border-slate-100 bg-white hover:border-slate-200 hover:shadow-md transition-all group">
                        <GradeBadge value={grade.value} />
                        <div className="flex-1">
                          <div className="flex justify-between items-start mb-1">
                            <h4 className="font-bold text-slate-900 text-lg">{subject?.name}</h4>
                            <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-2 py-1 rounded-md">
                              {grade.date ? format(new Date(grade.date), "dd MMM yyyy", { locale: bg }) : ""}
                            </span>
                          </div>
                          <div className="flex gap-2 mb-3">
                            <Badge variant="default" className="text-[10px] uppercase tracking-wider">{grade.type}</Badge>
                            <Badge variant="default" className="bg-blue-50 text-blue-700 text-[10px] uppercase tracking-wider">{grade.evaluationType}</Badge>
                          </div>
                          {grade.comment && (
                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex gap-2 items-start mt-2">
                              <MessageSquare className="w-4 h-4 text-slate-400 mt-0.5" />
                              <p className="text-sm text-slate-600 italic">"{grade.comment}"</p>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABSENCES TAB */}
        {activeTab === "absences" && (
          <div>
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-800">Регистър отсъствия</h3>
              <Button onClick={() => setIsAbsenceOpen(true)} className="gap-2 shadow-sm">
                <Plus className="w-4 h-4" /> Въведи отсъствие
              </Button>
            </div>
            <div className="p-6">
              {absences?.length === 0 ? (
                <div className="text-center text-slate-500 py-12">Няма въведени отсъствия.</div>
              ) : (
                <div className="overflow-x-auto border border-slate-100 rounded-xl">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="p-4 text-xs font-bold text-slate-500 uppercase">Дата</th>
                        <th className="p-4 text-xs font-bold text-slate-500 uppercase">Предмет</th>
                        <th className="p-4 text-xs font-bold text-slate-500 uppercase">Стойност</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {absences?.sort((a,b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()).map(abs => (
                        <tr key={abs.id}>
                          <td className="p-4 text-sm font-medium text-slate-700">
                             {abs.date ? format(new Date(abs.date), "dd.MM.yyyy") : ""}
                          </td>
                          <td className="p-4 text-sm font-semibold text-slate-900">
                            {subjects?.find(s => s.id === abs.subjectId)?.name}
                          </td>
                          <td className="p-4">
                            <Badge variant="danger" className="font-bold px-3 py-1">
                              {abs.value}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* REMARKS TAB */}
        {activeTab === "remarks" && (
          <div>
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-800">Отзиви</h3>
              <Button onClick={() => setIsRemarkOpen(true)} className="gap-2 shadow-sm">
                <Plus className="w-4 h-4" /> Въведи отзив
              </Button>
            </div>
            <div className="p-6 space-y-4">
              {remarks?.length === 0 ? (
                <div className="text-center text-slate-500 py-12">Няма въведени отзиви.</div>
              ) : (
                remarks?.sort((a,b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()).map(remark => (
                  <div key={remark.id} className={`p-5 rounded-xl border flex gap-4 ${remark.kind === "praise" ? "border-green-100 bg-green-50/40" : "border-rose-100 bg-rose-50/30"}`}>
                     <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${remark.kind === "praise" ? "bg-green-100 text-green-600" : "bg-rose-100 text-rose-500"}`}>
                        <MessageSquare className="w-5 h-5" />
                     </div>
                     <div>
                       <div className="flex gap-2 items-center mb-2">
                         <span className="font-bold text-slate-900">{subjects?.find(s => s.id === remark.subjectId)?.name}</span>
                         <span className="text-xs text-slate-400">•</span>
                         <span className="text-xs font-medium text-slate-500">{remark.date ? format(new Date(remark.date), "dd.MM.yyyy") : ""}</span>
                       </div>
                       <p className="text-slate-700 leading-relaxed">{remark.content}</p>
                     </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Card>

      {/* DIALOGS */}
      
      {/* Add Grade Form */}
      <Dialog isOpen={isGradeOpen} onClose={() => setIsGradeOpen(false)} title="Нанасяне на оценка">
        <form onSubmit={handleAddGrade} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <label className="text-sm font-semibold text-slate-700">Дата на оценката</label>
              <Input required type="date" name="date" defaultValue={todayStr} />
            </div>
            <div className="space-y-2 col-span-2">
              <label className="text-sm font-semibold text-slate-700">Предмет</label>
              <Select required name="subjectId">
                <option value="">Изберете предмет...</option>
                          {visibleSubjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Оценка</label>
              <Select required name="value" defaultValue="5" className="text-lg font-bold">
                <option value="2">2 — Слаб</option>
                <option value="3">3 — Среден</option>
                <option value="4">4 — Добър</option>
                <option value="5">5 — Много добър</option>
                <option value="6">6 — Отличен</option>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Тип</label>
              <Select required name="type" defaultValue="Текуща оценка">
                <option value="Текуща оценка">Текуща оценка</option>
                <option value="Срочна оценка">Срочна оценка</option>
                <option value="Годишна оценка">Годишна оценка</option>
              </Select>
            </div>
            <div className="space-y-2 col-span-2">
              <label className="text-sm font-semibold text-slate-700">Срок</label>
              <Select required name="term" defaultValue="1 срок">
                <option value="1 срок">1 срок</option>
                <option value="2 срок">2 срок</option>
              </Select>
            </div>
            <div className="space-y-2 col-span-2">
              <label className="text-sm font-semibold text-slate-700">Вид на изпитването</label>
              <Select required name="evaluationKind" defaultValue="Устно изпитване">
                <option value="Устно изпитване">Устно изпитване</option>
                <option value="Контролно">Контролно</option>
                <option value="Входно ниво">Входно ниво</option>
                <option value="Писмено изпитване">Писмено изпитване</option>
                <option value="Смарт тест">Смарт тест</option>
                <option value="Домашна работа">Домашна работа</option>
                <option value="Домашна работа">Домашна работа</option>
                <option value="Проект">Проект</option>
                <option value="Тест">Тест</option>
                <option value="Практическа задача">Практическа задача</option>
              </Select>
            </div>
            <div className="space-y-2 col-span-2">
              <label className="text-sm font-semibold text-slate-700">Коментар към оценката <span className="text-slate-400 font-normal">(по избор)</span></label>
              <Textarea name="comment" placeholder="Напр. Отлично представяне на презентацията..." />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" type="button" onClick={() => setIsGradeOpen(false)}>Отказ</Button>
            <Button type="submit" isLoading={createGrade.isPending}>Въведи оценка</Button>
          </div>
        </form>
      </Dialog>

      {/* Add Absence Form */}
      <Dialog isOpen={isAbsenceOpen} onClose={() => setIsAbsenceOpen(false)} title="Нанасяне на отсъствие">
        <form onSubmit={handleAddAbsence} className="space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Дата</label>
            <Input required type="date" name="date" defaultValue={todayStr} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Предмет</label>
            <Select required name="subjectId">
              <option value="">Изберете предмет...</option>
              {visibleSubjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Стойност</label>
            <Select required name="value" defaultValue="1">
              <option value="1">Цяло (1)</option>
              <option value="1/3">Закъснение (1/3)</option>
              <option value="1/2">Половина (1/2)</option>
            </Select>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" type="button" onClick={() => setIsAbsenceOpen(false)}>Отказ</Button>
            <Button type="submit" isLoading={createAbsence.isPending}>Въведи отсъствие</Button>
          </div>
        </form>
      </Dialog>

      {/* Add Remark Form */}
      <Dialog isOpen={isRemarkOpen} onClose={() => setIsRemarkOpen(false)} title="Въвеждане на забележка">
        <form onSubmit={handleAddRemark} className="space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Дата</label>
            <Input required type="date" name="date" defaultValue={todayStr} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Предмет</label>
            <Select required name="subjectId">
              <option value="">Изберете предмет...</option>
              {visibleSubjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Текст на забележката</label>
            <Textarea required name="content" placeholder="Опишете ситуацията..." className="min-h-[120px]" />
          </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Вид отзив</label>
              <Select required name="kind" defaultValue="remark">
                <option value="remark">Забележка</option>
                <option value="praise">Похвала</option>
              </Select>
            </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" type="button" onClick={() => setIsRemarkOpen(false)}>Отказ</Button>
            <Button type="submit" isLoading={createRemark.isPending}>Запази отзив</Button>
          </div>
        </form>
      </Dialog>

    </div>
  );
}
