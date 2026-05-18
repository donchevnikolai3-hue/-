import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useStudents, useCreateStudent } from "@/hooks/use-students";
import { useClasses } from "@/hooks/use-classes";
import { useGrades, useCreateGrade } from "@/hooks/use-grades";
import { useThemes, useCreateTheme } from "@/hooks/use-themes";
import { useRemarks, useCreateRemark } from "@/hooks/use-remarks";
import { useAbsences, useCreateAbsence } from "@/hooks/use-absences";
import { Button, Dialog, Input } from "@/components/ui/core";
import { Plus, Check, ChevronLeft, Info, HeartPulse, Trash2, Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

async function deleteGrade(gradeId: number) {
  const res = await fetch(`/api/grades/${gradeId}`, { method: "DELETE", credentials: "include" });
  if (!res.ok) throw new Error("Грешка при изтриване");
  return res.json();
}

const GRADE_COLORS: Record<number, { bg: string; text: string; ring: string }> = {
  2: { bg: "#dc3545", text: "white", ring: "#dc3545" },
  3: { bg: "#fd7e14", text: "white", ring: "#fd7e14" },
  4: { bg: "#ffc107", text: "#212529", ring: "#ffc107" },
  5: { bg: "#0d9fdb", text: "white", ring: "#0d9fdb" },
  6: { bg: "#198754", text: "white", ring: "#198754" },
};

type AbsenceType = "неуважително" | "закъснение" | "уважително" | null;

const ABSENCE_BUTTONS: { key: AbsenceType; label: string; activeBg: string; activeText: string }[] = [
  { key: null, label: "Присъства", activeBg: "#0d9fdb", activeText: "white" },
  { key: "неуважително", label: "Неуважително", activeBg: "#dc3545", activeText: "white" },
  { key: "закъснение", label: "Закъснение", activeBg: "#fd7e14", activeText: "white" },
  { key: "уважително", label: "Уважително", activeBg: "#198754", activeText: "white" },
];

type Tab = "grades" | "absences" | "remarks" | "themes";

export default function ClassDetails() {
  const [, params] = useRoute("/classes/:id");
  const classId = params?.id ? parseInt(params.id) : undefined;

  const { data: classes } = useClasses();
  const currentClass = classes?.find((c) => c.id === classId);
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

  const [activeTab, setActiveTab] = useState<Tab>("grades");
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [studentForm, setStudentForm] = useState({ firstName: "", lastName: "", number: "", isSen: false });
  const [selectedGrade, setSelectedGrade] = useState<{ id: number; value: number; type: string; comment: string | null } | null>(null);

  // Grades input state
  const [gradesInput, setGradesInput] = useState<{ [sId: number]: { value: number; comment: string } }>({});
  const [gradesDate, setGradesDate] = useState(new Date().toISOString().split("T")[0]);
  const [gradesType, setGradesType] = useState("Текуща оценка");

  // Absences input state - null = Присъства
  const [absencesInput, setAbsencesInput] = useState<{ [sId: number]: AbsenceType }>({});
  const [absencesDate, setAbsencesDate] = useState(new Date().toISOString().split("T")[0]);
  const [absencesInitialized, setAbsencesInitialized] = useState(false);

  // Remarks input
  const [remarksInput, setRemarksInput] = useState<{ [sId: number]: string }>({});

  // Themes
  const [newTheme, setNewTheme] = useState("");

  const initAbsences = () => {
    if (!absencesInitialized && students) {
      const init: { [sId: number]: AbsenceType } = {};
      students.forEach((s) => { init[s.id] = null; });
      setAbsencesInput(init);
      setAbsencesInitialized(true);
    }
  };

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    if (tab === "absences") initAbsences();
  };

  const sortedStudents = students?.slice().sort((a, b) => a.number - b.number) ?? [];
  const getStudentGrades = (sId: number) => grades?.filter((g) => g.studentId === sId) ?? [];
  const getStudentAbsences = (sId: number) => absences?.filter((a) => a.studentId === sId) ?? [];
  const getStudentRemarks = (sId: number) => remarks?.filter((r) => r.studentId === sId) ?? [];

  const pendingGrades = Object.keys(gradesInput).filter((k) => gradesInput[+k]?.value).length;
  const pendingAbsences = Object.keys(absencesInput).length;
  const pendingRemarks = Object.keys(remarksInput).filter((k) => remarksInput[+k]?.trim()).length;

  const handleSaveGrades = async () => {
    let count = 0;
    try {
      for (const sId in gradesInput) {
        const g = gradesInput[+sId];
        if (g?.value) {
          await createGradeMutation.mutateAsync({
            studentId: +sId,
            subjectId: 1,
            value: g.value,
            type: gradesType,
            evaluationType: "Текуща",
            comment: g.comment || undefined,
            date: new Date(gradesDate),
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

  const handleSaveAbsences = async () => {
    let count = 0;
    try {
      for (const sId in absencesInput) {
        const type = absencesInput[+sId];
        if (type === null) continue; // Присъства — skip
        const isExcused = type === "уважително";
        const value = type === "закъснение" ? "1/3" : "1";
        await createAbsenceMutation.mutateAsync({
          studentId: +sId,
          subjectId: 1,
          value,
          isExcused,
          date: new Date(absencesDate),
        });
        count++;
      }
      setAbsencesInput({});
      setAbsencesInitialized(false);
      toast({ title: "Успех", description: `${count} отсъствие(я) запазена(и).` });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleSaveRemarks = async () => {
    let count = 0;
    try {
      for (const sId in remarksInput) {
        const text = remarksInput[+sId];
        if (text?.trim()) {
          await createRemarkMutation.mutateAsync({ studentId: +sId, subjectId: 1, content: text });
          count++;
        }
      }
      setRemarksInput({});
      toast({ title: "Успех", description: `${count} забележка(и) запазена(и).` });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleSaveTheme = async () => {
    if (!classId || !newTheme.trim()) return;
    try {
      await createThemeMutation.mutateAsync({ classId, title: newTheme });
      setNewTheme("");
      toast({ title: "Успех", description: "Темата е добавена." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classId || !studentForm.firstName || !studentForm.lastName || !studentForm.number) return;
    try {
      await createStudentMutation.mutateAsync({
        firstName: studentForm.firstName,
        lastName: studentForm.lastName,
        number: parseInt(studentForm.number),
        classId,
        isSen: studentForm.isSen,
      });
      setStudentForm({ firstName: "", lastName: "", number: "", isSen: false });
      setIsAddStudentOpen(false);
      toast({ title: "Успех", description: "Ученикът е добавен." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  if (!classId) return <div>Невалиден клас</div>;
  if (studentsLoading) return <div className="p-8 text-center text-gray-400 text-sm">Зареждане...</div>;

  const tabs: { key: Tab; label: string }[] = [
    { key: "grades", label: "Оценки" },
    { key: "absences", label: "Отсъствия" },
    { key: "remarks", label: "Забележки" },
    { key: "themes", label: "Теми" },
  ];

  const hasPending =
    (activeTab === "grades" && pendingGrades > 0) ||
    (activeTab === "absences" && pendingAbsences > 0 && absencesInitialized) ||
    (activeTab === "remarks" && pendingRemarks > 0);

  const handleSave = () => {
    if (activeTab === "grades") handleSaveGrades();
    else if (activeTab === "absences") handleSaveAbsences();
    else if (activeTab === "remarks") handleSaveRemarks();
    else if (activeTab === "themes") handleSaveTheme();
  };

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-sm text-[#1a3a6a]">
        <Link href="/" className="hover:underline font-medium">Дневници</Link>
        <span className="text-gray-400">/</span>
        <span className="font-medium">{currentClass?.name ?? "..."}</span>
      </div>

      {/* Page header */}
      <div className="bg-white rounded-lg border border-gray-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-base font-bold text-[#1a3a6a]">
            Въвеждане на данни — {currentClass?.name ?? "..."}
          </h1>
          <span className="hidden sm:inline text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded">
            Математика
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {hasPending && (
            <button
              onClick={handleSave}
              disabled={createGradeMutation.isPending || createAbsenceMutation.isPending || createRemarkMutation.isPending}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-[#1a3a6a] text-white text-sm font-medium rounded hover:bg-[#162f57] transition-colors disabled:opacity-60"
              data-testid="button-save"
            >
              <Check className="w-3.5 h-3.5" />
              Запази
            </button>
          )}
          <Link href="/">
            <button className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 text-gray-600 text-sm rounded hover:bg-gray-50 transition-colors">
              <ChevronLeft className="w-3.5 h-3.5" />
              Назад
            </button>
          </Link>
          <button
            onClick={() => setIsAddStudentOpen(true)}
            className="flex items-center gap-1 px-3 py-1.5 bg-white border border-gray-300 text-gray-600 text-sm rounded hover:bg-gray-50 transition-colors"
            data-testid="button-add-student"
          >
            <Plus className="w-3.5 h-3.5" />
            Ученик
          </button>
          <button
            className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors"
            title="Настройки"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 bg-white rounded-t-lg overflow-hidden">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => handleTabChange(tab.key)}
            data-testid={`tab-${tab.key}`}
            className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.key
                ? "border-[#1a3a6a] text-[#1a3a6a] bg-blue-50/50"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ===================== GRADES TAB ===================== */}
      {activeTab === "grades" && (
        <div className="bg-white rounded-b-lg border border-t-0 border-gray-200 overflow-hidden">
          {/* Grade type + date selectors */}
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-gray-600">Вид на оценката</label>
              <select
                value={gradesType}
                onChange={(e) => setGradesType(e.target.value)}
                className="text-sm border border-gray-300 rounded px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-[#1a3a6a]"
                data-testid="select-grade-type"
              >
                <option>Текуща оценка</option>
                <option>Срочна оценка</option>
                <option>Годишна оценка</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-gray-600">Дата</label>
              <input
                type="date"
                value={gradesDate}
                onChange={(e) => setGradesDate(e.target.value)}
                className="text-sm border border-gray-300 rounded px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-[#1a3a6a]"
                data-testid="input-grades-date"
              />
            </div>

            {/* Bulk grade buttons */}
            <div className="flex items-center gap-1 ml-auto">
              <span className="text-xs text-gray-500 mr-1">Дай на всички:</span>
              {[2, 3, 4, 5, 6].map((g) => (
                <button
                  key={g}
                  title={`Дай ${g} на всички`}
                  onClick={() => {
                    const next: typeof gradesInput = {};
                    sortedStudents.forEach((s) => {
                      next[s.id] = { value: g, comment: gradesInput[s.id]?.comment || "" };
                    });
                    setGradesInput(next);
                  }}
                  style={{ background: GRADE_COLORS[g].bg, color: GRADE_COLORS[g].text }}
                  className="w-7 h-7 rounded text-xs font-bold hover:opacity-85 transition-opacity"
                >
                  {g}
                </button>
              ))}
              <button
                onClick={() => setGradesInput({})}
                className="ml-1 px-2 h-7 rounded text-xs bg-gray-200 text-gray-600 hover:bg-gray-300 transition-colors"
              >
                ✕
              </button>
            </div>
          </div>

          {sortedStudents.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">
              Няма добавени ученици.{" "}
              <button onClick={() => setIsAddStudentOpen(true)} className="text-[#1a3a6a] underline">
                Добавете ученик
              </button>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-100 bg-gray-50/50">
                  <th className="px-4 py-2 w-1/3">Ученик</th>
                  <th className="px-4 py-2">Оценка</th>
                  <th className="px-4 py-2 hidden sm:table-cell">Коментар</th>
                  <th className="px-4 py-2 hidden md:table-cell">Минали оценки</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sortedStudents.map((student) => {
                  const selected = gradesInput[student.id]?.value;
                  const pastGrades = getStudentGrades(student.id);
                  return (
                    <tr
                      key={student.id}
                      className={selected ? "bg-blue-50/40" : "hover:bg-gray-50/50"}
                      data-testid={`row-student-${student.id}`}
                    >
                      {/* Student name */}
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-gray-500 text-xs">{student.number}.</span>
                          <span className="font-medium text-gray-800">
                            {student.firstName} {student.lastName}
                          </span>
                          {student.isSen && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold bg-purple-100 text-purple-700 px-1 py-0.5 rounded-sm">
                              <HeartPulse className="w-2.5 h-2.5" />
                              СОП
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Grade buttons */}
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1">
                          {/* Empty/clear box */}
                          <button
                            onClick={() => {
                              const next = { ...gradesInput };
                              delete next[student.id];
                              setGradesInput(next);
                            }}
                            title="Изчисти"
                            className={`w-7 h-7 border-2 rounded flex items-center justify-center transition-colors ${
                              !selected
                                ? "border-[#0d9fdb] bg-blue-50"
                                : "border-gray-300 bg-white hover:border-gray-400"
                            }`}
                          />
                          {/* Grade buttons 2-6 */}
                          {[2, 3, 4, 5, 6].map((g) => (
                            <button
                              key={g}
                              onClick={() =>
                                setGradesInput({
                                  ...gradesInput,
                                  [student.id]: { value: g, comment: gradesInput[student.id]?.comment || "" },
                                })
                              }
                              style={{
                                background: GRADE_COLORS[g].bg,
                                color: GRADE_COLORS[g].text,
                                outline: selected === g ? "2px solid white" : "none",
                                boxShadow: selected === g ? `0 0 0 3px ${GRADE_COLORS[g].ring}` : "none",
                              }}
                              className="w-7 h-7 rounded text-xs font-bold transition-all hover:opacity-90"
                              data-testid={`button-grade-${g}-${student.id}`}
                            >
                              {g}
                            </button>
                          ))}
                          {selected && (
                            <span className="ml-1.5 text-sm font-semibold text-gray-700">
                              {selected}.00
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Comment */}
                      <td className="px-4 py-2.5 hidden sm:table-cell">
                        {selected ? (
                          <input
                            type="text"
                            value={gradesInput[student.id]?.comment || ""}
                            onChange={(e) =>
                              setGradesInput({
                                ...gradesInput,
                                [student.id]: { ...gradesInput[student.id], comment: e.target.value },
                              })
                            }
                            placeholder="Коментар..."
                            className="w-full border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-[#1a3a6a]"
                          />
                        ) : (
                          <span className="text-gray-300 text-xs">—</span>
                        )}
                      </td>

                      {/* Past grades */}
                      <td className="px-4 py-2.5 hidden md:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {pastGrades.slice(0, 6).map((pg) => (
                            <button
                              key={pg.id}
                              onClick={() => setSelectedGrade(pg)}
                              title={`${pg.value} — ${pg.type}`}
                              style={{ background: GRADE_COLORS[pg.value as keyof typeof GRADE_COLORS]?.bg, color: GRADE_COLORS[pg.value as keyof typeof GRADE_COLORS]?.text }}
                              className="w-6 h-6 rounded text-[11px] font-bold hover:opacity-80 transition-opacity group relative"
                              data-testid={`badge-grade-${pg.id}`}
                            >
                              {pg.value}
                            </button>
                          ))}
                          {pastGrades.length === 0 && (
                            <span className="text-gray-300 text-xs">—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ===================== ABSENCES TAB ===================== */}
      {activeTab === "absences" && (
        <div className="bg-white rounded-b-lg border border-t-0 border-gray-200 overflow-hidden">
          {/* Date selector */}
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 flex items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-gray-600">Дата</label>
              <input
                type="date"
                value={absencesDate}
                onChange={(e) => setAbsencesDate(e.target.value)}
                className="text-sm border border-gray-300 rounded px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-[#1a3a6a]"
                data-testid="input-absences-date"
              />
            </div>
            {!absencesInitialized && (
              <button
                onClick={initAbsences}
                className="px-3 py-1.5 bg-[#1a3a6a] text-white text-sm rounded hover:bg-[#162f57] transition-colors"
              >
                Започни въвеждане
              </button>
            )}
          </div>

          {/* Info banner */}
          <div className="mx-4 mt-3 flex items-start gap-2 bg-blue-50 border border-blue-200 rounded px-3 py-2 text-xs text-blue-700">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span>Изберете статус за всеки ученик. „Присъства" не записва отсъствие.</span>
          </div>

          {sortedStudents.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">Няма добавени ученици.</div>
          ) : (
            <table className="w-full text-sm mt-3">
              <thead>
                <tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-100 bg-gray-50/50">
                  <th className="px-4 py-2 w-1/3">Ученик</th>
                  <th className="px-4 py-2">Отсъствие</th>
                  <th className="px-4 py-2 hidden md:table-cell">Общо отсъствия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sortedStudents.map((student) => {
                  const choice = absencesInitialized ? absencesInput[student.id] : undefined;
                  const pastAbsences = getStudentAbsences(student.id);
                  return (
                    <tr
                      key={student.id}
                      className={choice !== null && choice !== undefined && absencesInitialized ? "bg-orange-50/30" : "hover:bg-gray-50/50"}
                      data-testid={`row-absence-${student.id}`}
                    >
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-gray-400 text-xs">{student.number}.</span>
                          <span className="font-medium text-gray-800">
                            {student.firstName} {student.lastName}
                          </span>
                          {student.isSen && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold bg-purple-100 text-purple-700 px-1 py-0.5 rounded-sm">
                              <HeartPulse className="w-2.5 h-2.5" />СОП
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {ABSENCE_BUTTONS.map(({ key, label, activeBg, activeText }) => {
                            const isActive = absencesInitialized && absencesInput[student.id] === key;
                            return (
                              <button
                                key={label}
                                onClick={() => {
                                  if (!absencesInitialized) initAbsences();
                                  setAbsencesInput((prev) => ({ ...prev, [student.id]: key }));
                                }}
                                style={
                                  isActive
                                    ? { background: activeBg, color: activeText, borderColor: activeBg }
                                    : {}
                                }
                                className={`px-3 py-1 rounded text-xs font-medium border transition-all ${
                                  isActive
                                    ? "font-semibold"
                                    : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"
                                }`}
                                data-testid={`button-absence-${label.toLowerCase()}-${student.id}`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 hidden md:table-cell text-xs text-gray-500">
                        {pastAbsences.length === 0 ? (
                          <span className="text-gray-300">—</span>
                        ) : (
                          <span>
                            {pastAbsences.filter((a) => !a.isExcused).length} неизв. /{" "}
                            {pastAbsences.filter((a) => a.isExcused).length} изв.
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {absencesInitialized && pendingAbsences > 0 && (
            <div className="px-4 py-3 border-t border-gray-100 flex justify-end">
              <button
                onClick={handleSaveAbsences}
                disabled={createAbsenceMutation.isPending}
                className="flex items-center gap-1.5 px-4 py-1.5 bg-[#1a3a6a] text-white text-sm rounded hover:bg-[#162f57] transition-colors disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                Запази отсъствията
              </button>
            </div>
          )}
        </div>
      )}

      {/* ===================== REMARKS TAB ===================== */}
      {activeTab === "remarks" && (
        <div className="bg-white rounded-b-lg border border-t-0 border-gray-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Забележки по математика</span>
            {pendingRemarks > 0 && (
              <button
                onClick={handleSaveRemarks}
                disabled={createRemarkMutation.isPending}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1a3a6a] text-white text-xs rounded hover:bg-[#162f57] transition-colors"
              >
                <Check className="w-3 h-3" />
                Запази ({pendingRemarks})
              </button>
            )}
          </div>
          {sortedStudents.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">Няма ученици.</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {sortedStudents.map((student) => {
                const pastRemarks = getStudentRemarks(student.id);
                return (
                  <div key={student.id} className="px-4 py-3" data-testid={`row-remark-${student.id}`}>
                    <div className="flex items-start gap-3">
                      <div className="pt-0.5 min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <span className="text-gray-400 text-xs">{student.number}.</span>
                          <span className="font-medium text-sm text-gray-800">
                            {student.firstName} {student.lastName}
                          </span>
                          {student.isSen && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold bg-purple-100 text-purple-700 px-1 py-0.5 rounded-sm">
                              <HeartPulse className="w-2.5 h-2.5" />СОП
                            </span>
                          )}
                          {pastRemarks.length > 0 && (
                            <span className="text-[10px] text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-sm">
                              {pastRemarks.length} забел.
                            </span>
                          )}
                        </div>
                        <textarea
                          value={remarksInput[student.id] || ""}
                          onChange={(e) =>
                            setRemarksInput({ ...remarksInput, [student.id]: e.target.value })
                          }
                          placeholder="Напишете забележка..."
                          rows={2}
                          className="w-full border border-gray-200 rounded px-2 py-1.5 text-xs resize-none focus:outline-none focus:ring-1 focus:ring-[#1a3a6a]"
                        />
                        {pastRemarks.length > 0 && (
                          <div className="mt-1.5 space-y-1">
                            {pastRemarks.map((r) => (
                              <div key={r.id} className="text-xs text-gray-500 bg-amber-50 border border-amber-100 rounded px-2 py-1 italic">
                                „{r.content}"
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================== THEMES TAB ===================== */}
      {activeTab === "themes" && (
        <div className="bg-white rounded-b-lg border border-t-0 border-gray-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
            <span className="text-sm font-medium text-gray-700">Теми по математика</span>
          </div>
          <div className="p-4 space-y-4">
            <div className="flex gap-2">
              <input
                value={newTheme}
                onChange={(e) => setNewTheme(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSaveTheme()}
                placeholder="Напр. Събиране и изваждане до 100"
                className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-[#1a3a6a]"
                data-testid="input-theme"
              />
              <button
                onClick={handleSaveTheme}
                disabled={!newTheme.trim() || createThemeMutation.isPending}
                className="flex items-center gap-1 px-3 py-1.5 bg-[#1a3a6a] text-white text-sm rounded hover:bg-[#162f57] transition-colors disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                Добави
              </button>
            </div>
            {themes?.length === 0 ? (
              <p className="text-center text-gray-400 text-sm py-6">Няма добавени теми.</p>
            ) : (
              <div className="space-y-1">
                {themes?.map((theme, i) => (
                  <div key={theme.id} className="flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-100 rounded text-sm text-gray-700">
                    <span className="text-gray-400 text-xs w-5 shrink-0">{i + 1}.</span>
                    <span>{theme.title}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Existing grades - full list (below table, collapsible) */}
      {activeTab === "grades" && (
        <details className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <summary className="px-4 py-3 text-sm font-medium text-gray-600 cursor-pointer hover:bg-gray-50 flex items-center justify-between list-none">
            <span>Дневник на оценките — {currentClass?.name}</span>
            <ChevronLeft className="w-4 h-4 rotate-[-90deg]" />
          </summary>
          <div className="divide-y divide-gray-100">
            {sortedStudents.map((student) => {
              const pastGrades = getStudentGrades(student.id);
              return (
                <div key={student.id} className="px-4 py-3 flex flex-wrap items-center gap-3">
                  <span className="text-sm text-gray-600 w-48">
                    {student.number}. {student.firstName} {student.lastName}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {pastGrades.length === 0 ? (
                      <span className="text-xs text-gray-300">Няма оценки</span>
                    ) : (
                      pastGrades
                        .sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime())
                        .map((pg) => (
                          <div
                            key={pg.id}
                            className="group relative"
                            data-testid={`grade-badge-${pg.id}`}
                          >
                            <button
                              onClick={() => setSelectedGrade(pg)}
                              style={{
                                background: GRADE_COLORS[pg.value as keyof typeof GRADE_COLORS]?.bg,
                                color: GRADE_COLORS[pg.value as keyof typeof GRADE_COLORS]?.text,
                              }}
                              className="w-7 h-7 rounded text-xs font-bold hover:opacity-80 transition-opacity"
                            >
                              {pg.value}
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteGrade(pg.id)
                                  .then(() => {
                                    queryClient.invalidateQueries({ queryKey: ["/api/grades"] });
                                    toast({ title: "Изтрита", description: "Оценката е изтрита." });
                                  })
                                  .catch((err) => toast({ title: "Грешка", description: err.message, variant: "destructive" }));
                              }}
                              className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] items-center justify-center hidden group-hover:flex"
                              title="Изтрий"
                            >
                              <Trash2 className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </details>
      )}

      {/* Grade detail dialog */}
      <Dialog isOpen={selectedGrade !== null} onClose={() => setSelectedGrade(null)} title="Детайли на оценката">
        {selectedGrade && (
          <div className="space-y-3">
            <div
              className="p-4 rounded-lg flex items-center gap-3"
              style={{ background: GRADE_COLORS[selectedGrade.value as keyof typeof GRADE_COLORS]?.bg + "20" }}
            >
              <span
                className="text-3xl font-bold"
                style={{ color: GRADE_COLORS[selectedGrade.value as keyof typeof GRADE_COLORS]?.bg }}
              >
                {selectedGrade.value}
              </span>
              <div>
                <p className="text-sm font-medium text-gray-700">{selectedGrade.type}</p>
              </div>
            </div>
            {selectedGrade.comment ? (
              <div className="bg-gray-50 border border-gray-200 rounded p-3">
                <p className="text-xs font-semibold text-gray-500 mb-1">КОМЕНТАР</p>
                <p className="text-sm text-gray-800">{selectedGrade.comment}</p>
              </div>
            ) : (
              <p className="text-center text-gray-400 text-sm">Няма коментар</p>
            )}
          </div>
        )}
      </Dialog>

      {/* Add Student dialog */}
      <Dialog isOpen={isAddStudentOpen} onClose={() => setIsAddStudentOpen(false)} title="Добавяне на ученик">
        <form onSubmit={handleAddStudent} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">Име</label>
              <Input
                required
                value={studentForm.firstName}
                onChange={(e) => setStudentForm({ ...studentForm, firstName: e.target.value })}
                placeholder="Иван"
                data-testid="input-first-name"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">Фамилия</label>
              <Input
                required
                value={studentForm.lastName}
                onChange={(e) => setStudentForm({ ...studentForm, lastName: e.target.value })}
                placeholder="Иванов"
                data-testid="input-last-name"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-700">Номер в клас</label>
            <Input
              required
              type="number"
              min="1"
              value={studentForm.number}
              onChange={(e) => setStudentForm({ ...studentForm, number: e.target.value })}
              placeholder="12"
              data-testid="input-student-number"
            />
          </div>
          <label className="flex items-center gap-3 p-3 border border-gray-200 rounded cursor-pointer hover:bg-gray-50 transition-colors">
            <input
              type="checkbox"
              className="w-4 h-4 accent-[#1a3a6a]"
              checked={studentForm.isSen}
              onChange={(e) => setStudentForm({ ...studentForm, isSen: e.target.checked })}
              data-testid="checkbox-sen"
            />
            <div>
              <p className="font-semibold text-sm text-gray-800">СОП</p>
              <p className="text-xs text-gray-500">Специални образователни потребности</p>
            </div>
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
            <Button variant="ghost" type="button" onClick={() => setIsAddStudentOpen(false)}>
              Отказ
            </Button>
            <Button type="submit" isLoading={createStudentMutation.isPending}>
              Добави
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
