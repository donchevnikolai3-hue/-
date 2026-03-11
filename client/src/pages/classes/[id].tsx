import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useStudents, useCreateStudent } from "@/hooks/use-students";
import { useClasses } from "@/hooks/use-classes";
import { useGrades, useCreateGrade } from "@/hooks/use-grades";
import { useThemes, useCreateTheme } from "@/hooks/use-themes";
import { useRemarks, useCreateRemark } from "@/hooks/use-remarks";
import { useAbsences, useCreateAbsence } from "@/hooks/use-absences";
import { Button, Card, Dialog, Input, Badge } from "@/components/ui/core";
import { Plus, ArrowLeft, HeartPulse, Save, Eye, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

async function deleteGrade(gradeId: number) {
  const res = await fetch(`/api/grades/${gradeId}`, { method: "DELETE", credentials: "include" });
  if (!res.ok) throw new Error("Грешка при изтриване");
  return res.json();
}

const GRADE_COLORS = {
  2: { button: "bg-red-500 hover:bg-red-600", text: "text-red-600", bg: "bg-red-50" },
  3: { button: "bg-orange-500 hover:bg-orange-600", text: "text-orange-600", bg: "bg-orange-50" },
  4: { button: "bg-yellow-500 hover:bg-yellow-600", text: "text-yellow-600", bg: "bg-yellow-50" },
  5: { button: "bg-blue-500 hover:bg-blue-600", text: "text-blue-600", bg: "bg-blue-50" },
  6: { button: "bg-green-500 hover:bg-green-600", text: "text-green-600", bg: "bg-green-50" }
};

export default function ClassDetails() {
  const [, params] = useRoute("/classes/:id");
  const classId = params?.id ? parseInt(params.id) : undefined;
  
  const { data: classes } = useClasses();
  const currentClass = classes?.find(c => c.id === classId);
  const { data: students, isLoading: studentsLoading } = useStudents(classId);
  const { data: themes } = useThemes(classId);
  const { data: grades } = useGrades();
  const { data: absences } = useAbsences();
  const { data: remarks } = useRemarks();
  
  const createGradeMutation = useCreateGrade();
  const createThemeMutation = useCreateTheme();
  const createRemarkMutation = useCreateRemark();
  const createAbsenceMutation = useCreateAbsence();
  const createStudentMutation = useCreateStudent();
  const { toast } = useToast();

  // States for adding students
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [selectedGrade, setSelectedGrade] = useState<{id: number, value: number, type: string, comment: string | null} | null>(null);
  const [studentForm, setStudentForm] = useState({ firstName: "", lastName: "", number: "", isSen: false });

  // States for GRADES - multiple entry
  const [gradesInput, setGradesInput] = useState<{[studentId: number]: {value: number, type: string, evaluationType: string, comment: string, date: string}}>({});
  const [gradesDate, setGradesDate] = useState(new Date().toISOString().split('T')[0]);
  const [gradesType, setGradesType] = useState("Текуща");
  const [gradesEvalType, setGradesEvalType] = useState("Контролно");

  // States for THEMES
  const [newTheme, setNewTheme] = useState("");

  // States for REMARKS - multiple entry
  const [remarksInput, setRemarksInput] = useState<{[studentId: number]: string}>({});

  // States for ABSENCES - multiple entry
  const [absencesInput, setAbsencesInput] = useState<{[studentId: number]: {value: string, isExcused: boolean, date: string}}>({});
  const [absencesDate, setAbsencesDate] = useState(new Date().toISOString().split('T')[0]);

  // States for view mode (ПРЕГЛЕД)
  const [viewMode, setViewMode] = useState<"input" | "view">("input");
  const [viewTab, setViewTab] = useState<"grades" | "absences" | "remarks" | "themes">("grades");
  
  // States for input type selection
  const [inputType, setInputType] = useState<"grades" | "absences" | "remarks" | "themes" | null>(null);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classId || !studentForm.firstName || !studentForm.lastName || !studentForm.number) return;
    
    try {
      await createStudentMutation.mutateAsync({
        firstName: studentForm.firstName,
        lastName: studentForm.lastName,
        number: parseInt(studentForm.number),
        classId: classId,
        isSen: studentForm.isSen
      });
      setStudentForm({ firstName: "", lastName: "", number: "", isSen: false });
      setIsAddStudentOpen(false);
      toast({ title: "Успех", description: "Ученикът е добавен успешно." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleSaveAllGrades = async () => {
    const mathSubject = 1;
    let count = 0;

    try {
      for (const studentId in gradesInput) {
        const grade = gradesInput[parseInt(studentId)];
        if (grade.value) {
          await createGradeMutation.mutateAsync({
            studentId: parseInt(studentId),
            subjectId: mathSubject,
            value: grade.value,
            type: grade.type || gradesType,
            evaluationType: grade.evaluationType || gradesEvalType,
            comment: grade.comment || undefined,
            date: new Date(grade.date || gradesDate)
          });
          count++;
        }
      }
      setGradesInput({});
      toast({ title: "Успех", description: `${count} оценка(и) запазена(и).` });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleSaveTheme = async () => {
    if (!classId || !newTheme.trim()) return;
    
    try {
      await createThemeMutation.mutateAsync({ classId, title: newTheme });
      setNewTheme("");
      toast({ title: "Успех", description: "Тема добавена успешно." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleSaveAllRemarks = async () => {
    const mathSubject = 1;
    let count = 0;

    try {
      for (const studentId in remarksInput) {
        const text = remarksInput[parseInt(studentId)];
        if (text?.trim()) {
          await createRemarkMutation.mutateAsync({
            studentId: parseInt(studentId),
            subjectId: mathSubject,
            content: text
          });
          count++;
        }
      }
      setRemarksInput({});
      toast({ title: "Успех", description: `${count} забележка(и) запазена(и).` });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleSaveAllAbsences = async () => {
    const mathSubject = 1;
    let count = 0;

    try {
      for (const studentId in absencesInput) {
        const abs = absencesInput[parseInt(studentId)];
        if (abs.value) {
          await createAbsenceMutation.mutateAsync({
            studentId: parseInt(studentId),
            subjectId: mathSubject,
            value: abs.value,
            isExcused: abs.isExcused,
            date: new Date(abs.date || absencesDate)
          });
          count++;
        }
      }
      setAbsencesInput({});
      toast({ title: "Успех", description: `${count} отсъствие(я) запазена(и).` });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const getStudentGrades = (studentId: number) => grades?.filter(g => g.studentId === studentId) || [];
  const getStudentAbsences = (studentId: number) => absences?.filter(a => a.studentId === studentId) || [];
  const getStudentRemarks = (studentId: number) => remarks?.filter(r => r.studentId === studentId) || [];

  if (!classId) return <div>Невалиден клас</div>;
  if (studentsLoading) return <div className="p-8 text-center text-slate-500">Зареждане...</div>;

  return (
    <div className="space-y-6">
      <Link href="/" className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-primary transition-colors">
        <ArrowLeft className="w-4 h-4 mr-1" /> Назад към всички класове
      </Link>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Клас {currentClass?.name || '...'}</h1>
          <p className="text-slate-500 mt-1">Управление на оценки, теми, отзиви и отсъствия</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button 
            onClick={() => {setViewMode("view"); setInputType(null);}}
            variant={viewMode === "view" ? "default" : "ghost"}
            size="sm"
            className="gap-2"
          >
            <Eye className="w-4 h-4" /> ПРЕГЛЕД
          </Button>
          {viewMode === "input" && !inputType ? (
            <>
              <Button onClick={() => setInputType("grades")} size="sm" className="gap-1">+ ОЦЕНКИ</Button>
              <Button onClick={() => setInputType("absences")} size="sm" variant="outline" className="gap-1">+ ОТСЪСТВИЯ</Button>
              <Button onClick={() => setInputType("remarks")} size="sm" variant="outline" className="gap-1">+ ОТЗИВИ</Button>
              <Button onClick={() => setInputType("themes")} size="sm" variant="outline" className="gap-1">+ ТЕМИ</Button>
              <Button onClick={() => setIsAddStudentOpen(true)} size="sm" className="gap-1 shadow-md"><Plus className="w-3 h-3" /> Ученик</Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => {setViewMode("input"); setInputType(null);}} className="gap-2">← Назад</Button>
              {viewMode === "input" && inputType && (
                <Button onClick={() => setIsAddStudentOpen(true)} size="sm" className="gap-1 shadow-md"><Plus className="w-3 h-3" /> Ученик</Button>
              )}
            </>
          )}
          {viewMode === "view" && (
            <Button 
              onClick={() => {setViewMode("input"); setInputType(null);}}
              size="sm"
              variant="outline"
              className="gap-2"
            >
              <Plus className="w-4 h-4" /> ВЪВЕЖДАНЕ
            </Button>
          )}
        </div>
      </div>

      {/* ==================== VIEW MODE ==================== */}
      {viewMode === "view" && (
        <div className="space-y-6">
          {/* View Tabs */}
          <div className="flex gap-2 p-1 bg-slate-100 rounded-xl w-full max-w-4xl">
            <button
              onClick={() => setViewTab("grades")}
              className={`flex-1 py-2 px-3 rounded-lg font-semibold text-sm transition-all ${viewTab === "grades" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:bg-slate-200"}`}
            >
              Оценки
            </button>
            <button
              onClick={() => setViewTab("absences")}
              className={`flex-1 py-2 px-3 rounded-lg font-semibold text-sm transition-all ${viewTab === "absences" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:bg-slate-200"}`}
            >
              Отсъствия
            </button>
            <button
              onClick={() => setViewTab("remarks")}
              className={`flex-1 py-2 px-3 rounded-lg font-semibold text-sm transition-all ${viewTab === "remarks" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:bg-slate-200"}`}
            >
              Отзиви
            </button>
            <button
              onClick={() => setViewTab("themes")}
              className={`flex-1 py-2 px-3 rounded-lg font-semibold text-sm transition-all ${viewTab === "themes" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:bg-slate-200"}`}
            >
              Теми
            </button>
          </div>

          {/* GRADES VIEW */}
          {viewTab === "grades" && (
            <Card className="overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-100">
                <h2 className="font-bold text-slate-900">Дневник на оценките</h2>
              </div>
              <div className="p-6">
                {students?.length === 0 ? (
                  <p className="text-center text-slate-500">Няма ученици.</p>
                ) : (
                  <div className="space-y-4">
                    {students?.sort((a, b) => a.number - b.number).map((student) => {
                      const studentGrades = getStudentGrades(student.id);
                      return (
                        <div key={student.id} className="border border-slate-200 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                              {student.firstName[0]}{student.lastName[0]}
                            </div>
                            <p className="font-semibold text-slate-900">{student.firstName} {student.lastName} (№{student.number})</p>
                          </div>
                          {studentGrades.length === 0 ? (
                            <p className="text-xs text-slate-500">Няма оценки</p>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {studentGrades.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()).map((g) => (
                                <div 
                                  key={g.id} 
                                  onClick={() => setSelectedGrade(g)}
                                  className={`px-3 py-2 rounded-lg text-sm font-bold text-white flex flex-col group cursor-pointer hover:shadow-lg transition-all min-w-[60px] ${GRADE_COLORS[g.value as keyof typeof GRADE_COLORS]?.button}`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-base">{g.value}</span>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        deleteGrade(g.id).then(() => {
                                          queryClient.invalidateQueries({ queryKey: ["/api/grades"] });
                                          toast({ title: "Успех", description: "Оценката е изтрита." });
                                        }).catch((err: any) => {
                                          toast({ title: "Грешка", description: err.message, variant: "destructive" });
                                        });
                                      }}
                                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                  <span className="text-[10px] font-normal opacity-90">{g.type}</span>
                                  <span className="text-[10px] font-normal opacity-80">{g.date ? new Date(g.date).toLocaleDateString('bg-BG', {day:'2-digit', month:'2-digit', year:'2-digit'}) : ''}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* ABSENCES VIEW */}
          {viewTab === "absences" && (
            <Card className="overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-100">
                <h2 className="font-bold text-slate-900">Регистър отсъствия</h2>
              </div>
              <div className="p-6">
                {students?.length === 0 ? (
                  <p className="text-center text-slate-500">Няма ученици.</p>
                ) : (
                  <div className="space-y-4">
                    {students?.sort((a, b) => a.number - b.number).map((student) => {
                      const studentAbsences = getStudentAbsences(student.id);
                      return (
                        <div key={student.id} className="border border-slate-200 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                              {student.firstName[0]}{student.lastName[0]}
                            </div>
                            <p className="font-semibold text-slate-900">{student.firstName} {student.lastName} (№{student.number})</p>
                          </div>
                          {studentAbsences.length === 0 ? (
                            <p className="text-xs text-slate-500">Няма отсъствия</p>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {studentAbsences.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()).map((a) => (
                                <div key={a.id} className={`flex flex-col px-3 py-2 rounded-lg border text-xs min-w-[70px] ${a.isExcused ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
                                  <span className="font-bold text-sm">{a.value} {a.isExcused ? "✓" : "✗"}</span>
                                  <span className="text-[10px] opacity-70">{a.isExcused ? "Извинено" : "Неизвинено"}</span>
                                  <span className="text-[10px] opacity-70">{a.date ? new Date(a.date).toLocaleDateString('bg-BG', {day:'2-digit', month:'2-digit', year:'2-digit'}) : ''}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* REMARKS VIEW */}
          {viewTab === "remarks" && (
            <Card className="overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-100">
                <h2 className="font-bold text-slate-900">Отзиви и забележки</h2>
              </div>
              <div className="p-6">
                {students?.length === 0 ? (
                  <p className="text-center text-slate-500">Няма ученици.</p>
                ) : (
                  <div className="space-y-4">
                    {students?.sort((a, b) => a.number - b.number).map((student) => {
                      const studentRemarks = getStudentRemarks(student.id);
                      return (
                        <div key={student.id} className="border border-slate-200 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                              {student.firstName[0]}{student.lastName[0]}
                            </div>
                            <p className="font-semibold text-slate-900">{student.firstName} {student.lastName} (№{student.number})</p>
                          </div>
                          {studentRemarks.length === 0 ? (
                            <p className="text-xs text-slate-500">Няма забележки</p>
                          ) : (
                            <div className="space-y-2">
                              {studentRemarks.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()).map((r) => (
                                <div key={r.id} className="bg-amber-50 border border-amber-200 p-3 rounded-lg">
                                  <p className="text-sm text-slate-700 italic">"{r.content}"</p>
                                  <p className="text-[11px] text-slate-400 mt-1">{r.date ? new Date(r.date).toLocaleDateString('bg-BG', {day:'2-digit', month:'long', year:'numeric'}) : ''}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* THEMES VIEW */}
          {viewTab === "themes" && (
            <Card className="overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-100">
                <h2 className="font-bold text-slate-900">Теми по математика</h2>
              </div>
              <div className="p-6">
                {themes?.length === 0 ? (
                  <p className="text-center text-slate-500">Няма теми.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {themes?.map((theme) => (
                      <div key={theme.id} className="p-4 border border-slate-200 rounded-lg bg-blue-50 border-blue-200">
                        <p className="font-semibold text-slate-900">{theme.title}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ==================== INPUT MODE ==================== */}
      {viewMode === "input" && !inputType && (
        <Card className="p-12 text-center">
          <p className="text-slate-600 text-lg">Изберете тип данни за въвеждане</p>
        </Card>
      )}

      {/* ==================== GRADES INPUT ==================== */}
      {inputType === "grades" && (
      <Card className="overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-slate-900">Оценки</h2>
            <p className="text-sm text-slate-500">Нанесяне на оценки по математика</p>
          </div>
          {Object.keys(gradesInput).length > 0 && (
            <Button 
              onClick={handleSaveAllGrades}
              isLoading={createGradeMutation.isPending}
              size="sm"
              className="gap-1"
            >
              <Save className="w-4 h-4" /> ЗАПАЗИ ({Object.keys(gradesInput).length})
            </Button>
          )}
        </div>
        
        <div className="p-6">
          <div className="mb-4 p-4 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Дата</label>
              <input
                type="date"
                value={gradesDate}
                onChange={(e) => setGradesDate(e.target.value)}
                className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Тип</label>
              <select
                value={gradesType}
                onChange={(e) => setGradesType(e.target.value)}
                className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
              >
                <option>Текуща</option>
                <option>Срочна</option>
                <option>Годишна</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Вид</label>
              <select
                value={gradesEvalType}
                onChange={(e) => setGradesEvalType(e.target.value)}
                className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
              >
                <option>Контролно</option>
                <option>Устно</option>
                <option>Домашно</option>
                <option>Проект</option>
                <option>Тест</option>
              </select>
            </div>
          </div>

          {students?.length === 0 ? (
            <p className="text-center text-slate-500">Няма ученици. Добавете ученик първо.</p>
          ) : (
            <>
              {/* BULK GRADE BUTTONS */}
              <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-xs font-semibold text-amber-800 mb-2">Дай на ВСИЧКИ ученици:</p>
                <div className="flex flex-wrap gap-2">
                  {[2, 3, 4, 5, 6].map((grade) => (
                    <button
                      key={grade}
                      onClick={() => {
                        const newInput: typeof gradesInput = {};
                        students?.forEach((s) => {
                          newInput[s.id] = { value: grade, type: gradesType, evaluationType: gradesEvalType, comment: gradesInput[s.id]?.comment || "", date: gradesDate };
                        });
                        setGradesInput(newInput);
                      }}
                      className={`w-10 h-10 rounded-lg text-sm font-bold text-white shadow-sm transition-all hover:scale-105 ${GRADE_COLORS[grade as keyof typeof GRADE_COLORS].button}`}
                    >
                      {grade}
                    </button>
                  ))}
                  <button
                    onClick={() => setGradesInput({})}
                    className="px-3 h-10 rounded-lg text-sm font-medium bg-slate-200 text-slate-600 hover:bg-slate-300 transition-all"
                  >
                    ✕ Изчисти
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {students?.sort((a, b) => a.number - b.number).map((student) => {
                  const studentGrades = getStudentGrades(student.id);
                  return (
                    <div key={student.id} className={`p-3 border rounded-lg transition-all ${gradesInput[student.id]?.value ? 'bg-blue-50 border-blue-300' : 'border-slate-200 hover:bg-slate-50'}`}>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <div className="w-8 h-8 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                            {student.firstName[0]}{student.lastName[0]}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1 flex-wrap">
                              <p className="font-semibold text-sm text-slate-900">{student.firstName} {student.lastName}</p>
                              {student.isSen && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-full">
                                  <HeartPulse className="w-2.5 h-2.5" /> СОП
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500">Оценки: {studentGrades.length}</p>
                          </div>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          {[2, 3, 4, 5, 6].map((grade) => (
                            <button
                              key={grade}
                              onClick={() => setGradesInput({...gradesInput, [student.id]: {value: grade, type: gradesType, evaluationType: gradesEvalType, comment: gradesInput[student.id]?.comment || "", date: gradesDate}})}
                              className={`w-9 h-9 rounded text-xs font-bold text-white transition-all ${GRADE_COLORS[grade as keyof typeof GRADE_COLORS].button} ${gradesInput[student.id]?.value === grade ? 'ring-2 ring-offset-1 ring-blue-500 scale-110' : ''}`}
                            >
                              {grade}
                            </button>
                          ))}
                          {gradesInput[student.id]?.value && (
                            <button
                              onClick={() => {
                                const next = {...gradesInput};
                                delete next[student.id];
                                setGradesInput(next);
                              }}
                              className="w-9 h-9 rounded text-xs font-bold bg-slate-200 text-slate-500 hover:bg-slate-300 transition-all"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>
                      
                      {gradesInput[student.id]?.value && (
                        <div className="mt-2 pt-2 border-t border-slate-200">
                          <textarea
                            value={gradesInput[student.id]?.comment || ""}
                            onChange={(e) => setGradesInput({...gradesInput, [student.id]: {...gradesInput[student.id], comment: e.target.value}})}
                            placeholder="Коментар..."
                            className="w-full px-2 py-1 border border-slate-200 rounded text-xs resize-none h-12"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </Card>
      )}

      {/* ==================== THEMES INPUT ==================== */}
      {inputType === "themes" && (
        <Card className="overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-slate-900">Теми по математика</h2>
            <p className="text-sm text-slate-500">Преглед и добавяне на теми</p>
          </div>
          {newTheme && (
            <Button 
              onClick={handleSaveTheme}
              isLoading={createThemeMutation.isPending}
              size="sm"
              className="gap-1"
            >
              <Save className="w-4 h-4" /> ЗАПАЗИ
            </Button>
          )}
        </div>
        
        <div className="p-6">
          <div className="space-y-3">
            <Input
              value={newTheme}
              onChange={(e) => setNewTheme(e.target.value)}
              placeholder="Напр. Събиране и изваждане до 100"
            />
            
            {themes?.length === 0 ? (
              <p className="text-center text-slate-500 py-4">Няма добавени теми.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {themes?.map((theme) => (
                  <div key={theme.id} className="p-3 border border-slate-200 rounded-lg bg-white">
                    <p className="font-semibold text-slate-900 text-sm">{theme.title}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        </Card>
      )}

      {/* ==================== REMARKS INPUT ==================== */}
      {inputType === "remarks" && (
        <Card className="overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-slate-900">Отзиви / Забележки</h2>
            <p className="text-sm text-slate-500">Добавяне на забележки</p>
          </div>
          {Object.keys(remarksInput).length > 0 && (
            <Button 
              onClick={handleSaveAllRemarks}
              isLoading={createRemarkMutation.isPending}
              size="sm"
              className="gap-1"
            >
              <Save className="w-4 h-4" /> ЗАПАЗИ ({Object.keys(remarksInput).length})
            </Button>
          )}
        </div>
        
        <div className="p-6">
          {students?.length === 0 ? (
            <p className="text-center text-slate-500">Няма ученици.</p>
          ) : (
            <div className="space-y-2">
              {students?.sort((a, b) => a.number - b.number).map((student) => {
                const studentRemarks = getStudentRemarks(student.id);
                return (
                  <div key={student.id} className={`p-3 border rounded-lg transition-all ${remarksInput[student.id] ? 'bg-purple-50 border-purple-300' : 'border-slate-200'}`}>
                    <button
                      onClick={() => setRemarksInput({...remarksInput, [student.id]: remarksInput[student.id] || ""})}
                      className="w-full text-left flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2 flex-1">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                          {student.firstName[0]}{student.lastName[0]}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-sm text-slate-900">{student.firstName} {student.lastName}</p>
                          <p className="text-xs text-slate-500">Забележки: {studentRemarks.length}</p>
                        </div>
                      </div>
                      <div className="text-lg text-slate-400">{remarksInput[student.id] ? '▼' : '▶'}</div>
                    </button>
                    
                    {remarksInput[student.id] !== undefined && (
                      <div className="mt-2 pt-2 border-t border-slate-200">
                        <textarea
                          value={remarksInput[student.id] || ""}
                          onChange={(e) => setRemarksInput({...remarksInput, [student.id]: e.target.value})}
                          placeholder="Напишете забележка..."
                          className="w-full px-2 py-1 border border-slate-200 rounded text-xs resize-none h-16"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        </Card>
      )}

      {/* ==================== ABSENCES INPUT ==================== */}
      {inputType === "absences" && (
        <Card className="overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-slate-900">Отсъствия</h2>
            <p className="text-sm text-slate-500">Отчитане на отсъствия</p>
          </div>
          {Object.keys(absencesInput).length > 0 && (
            <Button 
              onClick={handleSaveAllAbsences}
              isLoading={createAbsenceMutation.isPending}
              size="sm"
              className="gap-1"
            >
              <Save className="w-4 h-4" /> ЗАПАЗИ ({Object.keys(absencesInput).length})
            </Button>
          )}
        </div>
        
        <div className="p-6">
          <div className="mb-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
            <label className="text-xs font-semibold text-slate-700">Дата</label>
            <input
              type="date"
              value={absencesDate}
              onChange={(e) => setAbsencesDate(e.target.value)}
              className="w-full px-2 py-1 border border-slate-200 rounded text-sm mt-1"
            />
          </div>

          {students?.length === 0 ? (
            <p className="text-center text-slate-500">Няма ученици.</p>
          ) : (
            <div className="space-y-2">
              {students?.sort((a, b) => a.number - b.number).map((student) => {
                const studentAbsences = getStudentAbsences(student.id);
                return (
                  <div key={student.id} className={`p-3 border rounded-lg transition-all ${absencesInput[student.id]?.value ? 'bg-orange-50 border-orange-300' : 'border-slate-200 hover:bg-slate-50'}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 flex-1">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                          {student.firstName[0]}{student.lastName[0]}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-sm text-slate-900">{student.firstName} {student.lastName}</p>
                          <p className="text-xs text-slate-500">Отсъствия: {studentAbsences.length}</p>
                        </div>
                      </div>
                      <select
                        value={absencesInput[student.id]?.value || ""}
                        onChange={(e) => setAbsencesInput({...absencesInput, [student.id]: {...absencesInput[student.id] || {value: "", isExcused: false, date: absencesDate}, value: e.target.value}})}
                        className="px-2 py-1 border border-slate-200 rounded text-xs"
                      >
                        <option value="">Няма</option>
                        <option value="1">Цяло (1)</option>
                        <option value="1/2">Половина (1/2)</option>
                        <option value="1/3">Трета (1/3)</option>
                      </select>
                    </div>

                    {absencesInput[student.id]?.value && (
                      <div className="mt-2 pt-2 border-t border-slate-200 flex items-center gap-2">
                        <label className="flex items-center gap-2 flex-1 text-xs">
                          <input 
                            type="checkbox"
                            checked={absencesInput[student.id]?.isExcused || false}
                            onChange={(e) => setAbsencesInput({...absencesInput, [student.id]: {...absencesInput[student.id], isExcused: e.target.checked}})}
                            className="w-3 h-3 rounded accent-primary"
                          />
                          <span>Извинено</span>
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        </Card>
      )}

      {/* Grade Details Dialog */}
      <Dialog 
        isOpen={selectedGrade !== null} 
        onClose={() => setSelectedGrade(null)} 
        title="Детали на оценката"
      >
        {selectedGrade && (
          <div className="space-y-4">
            <div className={`p-4 rounded-lg ${GRADE_COLORS[selectedGrade.value as keyof typeof GRADE_COLORS]?.bg}`}>
              <div className={`text-3xl font-bold ${GRADE_COLORS[selectedGrade.value as keyof typeof GRADE_COLORS]?.text}`}>
                {selectedGrade.value}
              </div>
              <p className="text-sm text-slate-600 mt-2">Тип: {selectedGrade.type}</p>
            </div>
            {selectedGrade.comment && (
              <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
                <p className="text-xs font-semibold text-slate-600 mb-1">КОМЕНТАР:</p>
                <p className="text-slate-900">{selectedGrade.comment}</p>
              </div>
            )}
            {!selectedGrade.comment && (
              <p className="text-center text-slate-500 text-sm">Няма коментар</p>
            )}
          </div>
        )}
      </Dialog>

      {/* Add Student Dialog */}
      <Dialog isOpen={isAddStudentOpen} onClose={() => setIsAddStudentOpen(false)} title="Добавяне на ученик">
        <form onSubmit={handleAddStudent} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Име</label>
              <Input 
                required
                value={studentForm.firstName}
                onChange={(e) => setStudentForm({...studentForm, firstName: e.target.value})}
                placeholder="Иван"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Фамилия</label>
              <Input 
                required
                value={studentForm.lastName}
                onChange={(e) => setStudentForm({...studentForm, lastName: e.target.value})}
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
              value={studentForm.number}
              onChange={(e) => setStudentForm({...studentForm, number: e.target.value})}
              placeholder="12"
            />
          </div>
          
          <div className="pt-2 pb-2">
            <label className="flex items-center gap-3 p-4 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
              <input 
                type="checkbox" 
                className="w-5 h-5 rounded text-primary accent-primary"
                checked={studentForm.isSen}
                onChange={(e) => setStudentForm({...studentForm, isSen: e.target.checked})}
              />
              <div>
                <p className="font-semibold text-slate-800">СОП</p>
                <p className="text-xs text-slate-500">Специални образователни потребности</p>
              </div>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" type="button" onClick={() => setIsAddStudentOpen(false)}>Отказ</Button>
            <Button type="submit" isLoading={createStudentMutation.isPending}>Добави</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
