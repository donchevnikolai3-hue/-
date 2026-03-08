import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useStudents, useCreateStudent } from "@/hooks/use-students";
import { useClasses } from "@/hooks/use-classes";
import { useGrades, useCreateGrade } from "@/hooks/use-grades";
import { useThemes, useCreateTheme } from "@/hooks/use-themes";
import { Button, Card, Dialog, Input, Badge } from "@/components/ui/core";
import { Plus, ArrowLeft, HeartPulse } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const GRADE_COLORS = {
  2: { bg: "bg-red-50", border: "border-red-200", button: "bg-red-500 hover:bg-red-600", text: "text-white" },
  3: { bg: "bg-orange-50", border: "border-orange-200", button: "bg-orange-500 hover:bg-orange-600", text: "text-white" },
  4: { bg: "bg-yellow-50", border: "border-yellow-200", button: "bg-yellow-500 hover:bg-yellow-600", text: "text-white" },
  5: { bg: "bg-blue-50", border: "border-blue-200", button: "bg-blue-500 hover:bg-blue-600", text: "text-white" },
  6: { bg: "bg-green-50", border: "border-green-200", button: "bg-green-500 hover:bg-green-600", text: "text-white" }
};

export default function ClassDetails() {
  const [, params] = useRoute("/classes/:id");
  const classId = params?.id ? parseInt(params.id) : undefined;
  
  const { data: classes } = useClasses();
  const currentClass = classes?.find(c => c.id === classId);
  const { data: students, isLoading: studentsLoading } = useStudents(classId);
  const { data: grades } = useGrades();
  const { data: themes } = useThemes(classId);
  const createGradeMutation = useCreateGrade();
  const createThemeMutation = useCreateTheme();
  const createStudentMutation = useCreateStudent();
  const { toast } = useToast();

  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [isAddThemeOpen, setIsAddThemeOpen] = useState(false);
  const [studentForm, setStudentForm] = useState({ firstName: "", lastName: "", number: "", isSen: false });
  const [themeForm, setThemeForm] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<number | null>(null);
  const [gradeForm, setGradeForm] = useState({ value: 0, type: "Текуща", evaluationType: "Контролно", comment: "", date: new Date().toISOString().split('T')[0] });
  const [pendingGrades, setPendingGrades] = useState<any[]>([]);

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

  const handleAddTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classId || !themeForm.trim()) return;
    
    try {
      await createThemeMutation.mutateAsync({ classId, title: themeForm });
      setThemeForm("");
      setIsAddThemeOpen(false);
      toast({ title: "Успех", description: "Тема добавена успешно." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleSelectGrade = (studentId: number, gradeValue: number) => {
    setSelectedStudent(studentId);
    setGradeForm({ ...gradeForm, value: gradeValue });
  };

  const handleSaveGrade = async () => {
    if (!selectedStudent || !gradeForm.value) return;
    
    try {
      // Get the math subject ID
      const mathSubject = 1; // Based on our seed, Математика is ID 1
      
      const newGrade = {
        studentId: selectedStudent,
        subjectId: mathSubject,
        value: gradeForm.value,
        type: gradeForm.type,
        evaluationType: gradeForm.evaluationType,
        comment: gradeForm.comment || undefined,
        date: gradeForm.date ? new Date(gradeForm.date) : new Date()
      };
      
      await createGradeMutation.mutateAsync(newGrade);
      setSelectedStudent(null);
      setGradeForm({ value: 0, type: "Текуща", evaluationType: "Контролно", comment: "", date: new Date().toISOString().split('T')[0] });
      toast({ title: "Успех", description: "Оценката е запазена." });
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
          <p className="text-slate-500 mt-1">Въведете оценки, темите и други данни директно от тук.</p>
        </div>
        <Button onClick={() => setIsAddStudentOpen(true)} className="gap-2 shadow-md">
          <Plus className="w-4 h-4" /> Добави ученик
        </Button>
      </div>

      {/* Grades Section */}
      <Card className="overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100">
          <h2 className="font-bold text-slate-900">Нанесяне на оценки</h2>
          <p className="text-sm text-slate-500">Кликнете на оценката на ученика</p>
        </div>
        
        <div className="p-6">
          {students?.length === 0 ? (
            <p className="text-center text-slate-500">Няма ученици. Добавете ученик първо.</p>
          ) : (
            <div className="space-y-3">
              {students?.sort((a, b) => a.number - b.number).map((student) => (
                <div key={student.id} className="flex items-center justify-between p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                      {student.firstName[0]}{student.lastName[0]}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">{student.firstName} {student.lastName}</p>
                      <p className="text-xs text-slate-500">№{student.number}</p>
                    </div>
                    {student.isSen && <Badge className="ml-auto"><HeartPulse className="w-3 h-3 mr-1" /> СОП</Badge>}
                  </div>
                  <div className="flex gap-2">
                    {[2, 3, 4, 5, 6].map((grade) => (
                      <button
                        key={grade}
                        onClick={() => handleSelectGrade(student.id, grade)}
                        className={`w-10 h-10 rounded-lg font-bold text-sm transition-all ${GRADE_COLORS[grade as keyof typeof GRADE_COLORS].button} ${GRADE_COLORS[grade as keyof typeof GRADE_COLORS].text}`}
                      >
                        {grade}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedStudent && (
            <div className="mt-6 p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <h3 className="font-bold mb-4 text-slate-900">Детайли на оценката</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Дата</label>
                    <input
                      type="date"
                      value={gradeForm.date}
                      onChange={(e) => setGradeForm({ ...gradeForm, date: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Тип</label>
                    <select
                      value={gradeForm.type}
                      onChange={(e) => setGradeForm({ ...gradeForm, type: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    >
                      <option>Текуща</option>
                      <option>Срочна</option>
                      <option>Годишна</option>
                    </select>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Вид изпитване</label>
                  <select
                    value={gradeForm.evaluationType}
                    onChange={(e) => setGradeForm({ ...gradeForm, evaluationType: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  >
                    <option>Контролно</option>
                    <option>Устно изпитване</option>
                    <option>Домашно</option>
                    <option>Проект</option>
                    <option>Проверка</option>
                    <option>Тест</option>
                  </select>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Коментар (опционално)</label>
                  <textarea
                    value={gradeForm.comment}
                    onChange={(e) => setGradeForm({ ...gradeForm, comment: e.target.value })}
                    placeholder="Напишете коментар..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm resize-none h-20"
                  />
                </div>
                
                <div className="flex gap-2 pt-4">
                  <Button
                    onClick={handleSaveGrade}
                    isLoading={createGradeMutation.isPending}
                    className="flex-1"
                  >
                    Запази оценката
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => setSelectedStudent(null)}
                    className="flex-1"
                  >
                    Отказ
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Themes Section */}
      <Card className="overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="font-bold text-slate-900">Теми по математика</h2>
              <p className="text-sm text-slate-500">Преглед и управление на темите</p>
            </div>
            <Button size="sm" onClick={() => setIsAddThemeOpen(true)} className="gap-1">
              <Plus className="w-3 h-3" /> Добави тема
            </Button>
          </div>
        </div>
        
        <div className="p-6">
          {themes?.length === 0 ? (
            <p className="text-center text-slate-500">Няма добавени теми.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {themes?.map((theme) => (
                <div key={theme.id} className="p-3 border border-slate-200 rounded-lg bg-white">
                  <p className="font-semibold text-slate-900">{theme.title}</p>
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

      {/* Add Theme Dialog */}
      <Dialog isOpen={isAddThemeOpen} onClose={() => setIsAddThemeOpen(false)} title="Добавяне на тема">
        <form onSubmit={handleAddTheme} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Заглавие на тема</label>
            <Input 
              value={themeForm}
              onChange={(e) => setThemeForm(e.target.value)}
              placeholder="Напр. Събиране и изваждане до 100"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" type="button" onClick={() => setIsAddThemeOpen(false)}>Отказ</Button>
            <Button type="submit" isLoading={createThemeMutation.isPending}>Запази</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
