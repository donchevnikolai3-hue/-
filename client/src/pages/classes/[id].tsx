import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useStudents, useCreateStudent } from "@/hooks/use-students";
import { useClasses } from "@/hooks/use-classes";
import { useGrades, useCreateGrade } from "@/hooks/use-grades";
import { useThemes, useCreateTheme } from "@/hooks/use-themes";
import { useRemarks, useCreateRemark } from "@/hooks/use-remarks";
import { useAbsences, useCreateAbsence } from "@/hooks/use-absences";
import { Button, Card, Dialog, Input, Badge } from "@/components/ui/core";
import { Plus, ArrowLeft, HeartPulse, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const GRADE_COLORS = {
  2: { button: "bg-red-500 hover:bg-red-600" },
  3: { button: "bg-orange-500 hover:bg-orange-600" },
  4: { button: "bg-yellow-500 hover:bg-yellow-600" },
  5: { button: "bg-blue-500 hover:bg-blue-600" },
  6: { button: "bg-green-500 hover:bg-green-600" }
};

export default function ClassDetails() {
  const [, params] = useRoute("/classes/:id");
  const classId = params?.id ? parseInt(params.id) : undefined;
  
  const { data: classes } = useClasses();
  const currentClass = classes?.find(c => c.id === classId);
  const { data: students, isLoading: studentsLoading } = useStudents(classId);
  const { data: themes } = useThemes(classId);
  const createGradeMutation = useCreateGrade();
  const createThemeMutation = useCreateTheme();
  const createRemarkMutation = useCreateRemark();
  const createAbsenceMutation = useCreateAbsence();
  const createStudentMutation = useCreateStudent();
  const { toast } = useToast();

  // States for adding students
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [studentForm, setStudentForm] = useState({ firstName: "", lastName: "", number: "", isSen: false });

  // States for GRADES section
  const [selectedStudentForGrade, setSelectedStudentForGrade] = useState<number | null>(null);
  const [gradeForm, setGradeForm] = useState({ value: 0, type: "Текуща", evaluationType: "Контролно", comment: "", date: new Date().toISOString().split('T')[0] });

  // States for THEMES section
  const [newTheme, setNewTheme] = useState("");

  // States for REMARKS section
  const [selectedStudentForRemark, setSelectedStudentForRemark] = useState<number | null>(null);
  const [remarkText, setRemarkText] = useState("");

  // States for ABSENCES section
  const [selectedStudentForAbsence, setSelectedStudentForAbsence] = useState<number | null>(null);
  const [absenceForm, setAbsenceForm] = useState({ value: "1", isExcused: false, date: new Date().toISOString().split('T')[0] });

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

  const handleSaveGrade = async () => {
    if (!selectedStudentForGrade || !gradeForm.value) {
      toast({ title: "Грешка", description: "Изберете оценка", variant: "destructive" });
      return;
    }
    
    try {
      const mathSubject = 1;
      await createGradeMutation.mutateAsync({
        studentId: selectedStudentForGrade,
        subjectId: mathSubject,
        value: gradeForm.value,
        type: gradeForm.type,
        evaluationType: gradeForm.evaluationType,
        comment: gradeForm.comment || undefined,
        date: gradeForm.date ? new Date(gradeForm.date) : new Date()
      });
      setSelectedStudentForGrade(null);
      setGradeForm({ value: 0, type: "Текуща", evaluationType: "Контролно", comment: "", date: new Date().toISOString().split('T')[0] });
      toast({ title: "Успех", description: "Оценката е запазена." });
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

  const handleSaveRemark = async () => {
    if (!selectedStudentForRemark || !remarkText.trim()) return;
    
    try {
      const mathSubject = 1;
      await createRemarkMutation.mutateAsync({
        studentId: selectedStudentForRemark,
        subjectId: mathSubject,
        content: remarkText
      });
      setSelectedStudentForRemark(null);
      setRemarkText("");
      toast({ title: "Успех", description: "Забележката е запазена." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleSaveAbsence = async () => {
    if (!selectedStudentForAbsence) {
      toast({ title: "Грешка", description: "Изберете ученик", variant: "destructive" });
      return;
    }
    
    try {
      const mathSubject = 1;
      await createAbsenceMutation.mutateAsync({
        studentId: selectedStudentForAbsence,
        subjectId: mathSubject,
        value: absenceForm.value,
        isExcused: absenceForm.isExcused,
        date: absenceForm.date ? new Date(absenceForm.date) : new Date()
      });
      setSelectedStudentForAbsence(null);
      setAbsenceForm({ value: "1", isExcused: false, date: new Date().toISOString().split('T')[0] });
      toast({ title: "Успех", description: "Отсъствието е запазено." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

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
        <Button onClick={() => setIsAddStudentOpen(true)} className="gap-2 shadow-md">
          <Plus className="w-4 h-4" /> Добави ученик
        </Button>
      </div>

      {/* ==================== GRADES SECTION ==================== */}
      <Card className="overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-slate-900">Оценки</h2>
            <p className="text-sm text-slate-500">Нанесяне на оценки по математика</p>
          </div>
          {selectedStudentForGrade && (
            <Button 
              onClick={handleSaveGrade}
              isLoading={createGradeMutation.isPending}
              size="sm"
              className="gap-1"
            >
              <Save className="w-4 h-4" /> ЗАПАЗИ
            </Button>
          )}
        </div>
        
        <div className="p-6">
          {students?.length === 0 ? (
            <p className="text-center text-slate-500">Няма ученици. Добавете ученик първо.</p>
          ) : (
            <div className="space-y-3">
              {students?.sort((a, b) => a.number - b.number).map((student) => (
                <div key={student.id} className={`p-4 border rounded-xl transition-all ${selectedStudentForGrade === student.id ? 'bg-blue-50 border-blue-300' : 'border-slate-200 hover:bg-slate-50'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                        {student.firstName[0]}{student.lastName[0]}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{student.firstName} {student.lastName}</p>
                        <p className="text-xs text-slate-500">№{student.number}</p>
                      </div>
                      {student.isSen && <Badge className="ml-2"><HeartPulse className="w-3 h-3 mr-1" /> СОП</Badge>}
                    </div>
                    <div className="flex gap-2">
                      {[2, 3, 4, 5, 6].map((grade) => (
                        <button
                          key={grade}
                          onClick={() => {
                            setSelectedStudentForGrade(student.id);
                            setGradeForm({ ...gradeForm, value: grade });
                          }}
                          className={`w-10 h-10 rounded-lg font-bold text-sm text-white transition-all ${GRADE_COLORS[grade as keyof typeof GRADE_COLORS].button} ${selectedStudentForGrade === student.id && gradeForm.value === grade ? 'ring-2 ring-offset-2 ring-blue-500' : ''}`}
                        >
                          {grade}
                        </button>
                      ))}
                    </div>
                  </div>

                  {selectedStudentForGrade === student.id && (
                    <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-700">Дата</label>
                          <input
                            type="date"
                            value={gradeForm.date}
                            onChange={(e) => setGradeForm({ ...gradeForm, date: e.target.value })}
                            className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-700">Тип</label>
                          <select
                            value={gradeForm.type}
                            onChange={(e) => setGradeForm({ ...gradeForm, type: e.target.value })}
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
                            value={gradeForm.evaluationType}
                            onChange={(e) => setGradeForm({ ...gradeForm, evaluationType: e.target.value })}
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
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700">Коментар</label>
                        <textarea
                          value={gradeForm.comment}
                          onChange={(e) => setGradeForm({ ...gradeForm, comment: e.target.value })}
                          placeholder="Напишете коментар..."
                          className="w-full px-2 py-1 border border-slate-200 rounded text-sm resize-none h-16"
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedStudentForGrade(null);
                            setGradeForm({ value: 0, type: "Текуща", evaluationType: "Контролно", comment: "", date: new Date().toISOString().split('T')[0] });
                          }}
                          className="flex-1"
                        >
                          Отказ
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* ==================== THEMES SECTION ==================== */}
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

      {/* ==================== REMARKS SECTION ==================== */}
      <Card className="overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-slate-900">Отзиви / Забележки</h2>
            <p className="text-sm text-slate-500">Добавяне на забележки за учениците</p>
          </div>
          {selectedStudentForRemark && remarkText && (
            <Button 
              onClick={handleSaveRemark}
              isLoading={createRemarkMutation.isPending}
              size="sm"
              className="gap-1"
            >
              <Save className="w-4 h-4" /> ЗАПАЗИ
            </Button>
          )}
        </div>
        
        <div className="p-6">
          {students?.length === 0 ? (
            <p className="text-center text-slate-500">Няма ученици.</p>
          ) : (
            <div className="space-y-3">
              {students?.sort((a, b) => a.number - b.number).map((student) => (
                <div key={student.id} className={`p-4 border rounded-xl transition-all ${selectedStudentForRemark === student.id ? 'bg-purple-50 border-purple-300' : 'border-slate-200'}`}>
                  <button
                    onClick={() => setSelectedStudentForRemark(selectedStudentForRemark === student.id ? null : student.id)}
                    className="w-full text-left flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                        {student.firstName[0]}{student.lastName[0]}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{student.firstName} {student.lastName}</p>
                        <p className="text-xs text-slate-500">№{student.number}</p>
                      </div>
                    </div>
                    <div className="text-2xl text-slate-400">{selectedStudentForRemark === student.id ? '▼' : '▶'}</div>
                  </button>
                  
                  {selectedStudentForRemark === student.id && (
                    <div className="mt-3 pt-3 border-t border-slate-200">
                      <textarea
                        value={remarkText}
                        onChange={(e) => setRemarkText(e.target.value)}
                        placeholder="Напишете забележка за ученика..."
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm resize-none h-20"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* ==================== ABSENCES SECTION ==================== */}
      <Card className="overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-slate-900">Отсъствия</h2>
            <p className="text-sm text-slate-500">Отчитане на отсъствия</p>
          </div>
          {selectedStudentForAbsence && (
            <Button 
              onClick={handleSaveAbsence}
              isLoading={createAbsenceMutation.isPending}
              size="sm"
              className="gap-1"
            >
              <Save className="w-4 h-4" /> ЗАПАЗИ
            </Button>
          )}
        </div>
        
        <div className="p-6">
          {students?.length === 0 ? (
            <p className="text-center text-slate-500">Няма ученици.</p>
          ) : (
            <div className="space-y-3">
              {students?.sort((a, b) => a.number - b.number).map((student) => (
                <div key={student.id} className={`p-4 border rounded-xl transition-all ${selectedStudentForAbsence === student.id ? 'bg-orange-50 border-orange-300' : 'border-slate-200'}`}>
                  <button
                    onClick={() => setSelectedStudentForAbsence(selectedStudentForAbsence === student.id ? null : student.id)}
                    className="w-full text-left flex items-center justify-between mb-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                        {student.firstName[0]}{student.lastName[0]}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{student.firstName} {student.lastName}</p>
                        <p className="text-xs text-slate-500">№{student.number}</p>
                      </div>
                    </div>
                    <div className="text-2xl text-slate-400">{selectedStudentForAbsence === student.id ? '▼' : '▶'}</div>
                  </button>

                  {selectedStudentForAbsence === student.id && (
                    <div className="pt-3 border-t border-slate-200 space-y-3">
                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-700">Дата</label>
                          <input
                            type="date"
                            value={absenceForm.date}
                            onChange={(e) => setAbsenceForm({ ...absenceForm, date: e.target.value })}
                            className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-700">Отсъствие</label>
                          <select
                            value={absenceForm.value}
                            onChange={(e) => setAbsenceForm({ ...absenceForm, value: e.target.value })}
                            className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                          >
                            <option value="1">1 (Цял час)</option>
                            <option value="1/2">1/2 (Половин час)</option>
                            <option value="1/3">1/3 (Трета час)</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-700">Извинено</label>
                          <label className="flex items-center gap-2 px-2 py-1">
                            <input 
                              type="checkbox"
                              checked={absenceForm.isExcused}
                              onChange={(e) => setAbsenceForm({ ...absenceForm, isExcused: e.target.checked })}
                              className="w-4 h-4 rounded accent-primary"
                            />
                            <span className="text-sm">Да</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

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
