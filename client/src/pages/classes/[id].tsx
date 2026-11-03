import { useState, Fragment } from "react";
import { useRoute, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useStudents, useCreateStudent, useUpdateStudent } from "@/hooks/use-students";
import { useClasses } from "@/hooks/use-classes";
import { useGrades, useCreateGrade } from "@/hooks/use-grades";
import { useSubjects } from "@/hooks/use-subjects";
import { useThemes, useCreateTheme } from "@/hooks/use-themes";
import { useRemarks, useCreateRemark } from "@/hooks/use-remarks";
import { useAbsences, useCreateAbsence } from "@/hooks/use-absences";
import { Button, Dialog, Input } from "@/components/ui/core";
import { Plus, Check, ChevronLeft, Info, HeartPulse, Trash2, Settings, Eye, AlertTriangle, Clock, ShieldAlert } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { getSession, saveSession } from "@/pages/login";
import type { Schedule } from "@shared/schema";

/* ─── schedule helpers ────────────────────────────────── */
function nowTime(): string {
  const n = new Date();
  return `${String(n.getHours()).padStart(2,"0")}:${String(n.getMinutes()).padStart(2,"0")}`;
}
function todayDow(): number {
  const d = new Date().getDay(); // 0=Sun
  return d === 0 ? 7 : d; // 1=Mon…7=Sun
}
type ScheduleStatus = "no_schedule" | "upcoming" | "active" | "past";
function getSrokT(g: { evaluationType?: string | null; date?: string | Date | null }): 1 | 2 {
  if (g.evaluationType === "1 срок") return 1;
  if (g.evaluationType === "2 срок") return 2;
  const d = g.date;
  if (!d) return 1;
  const m = new Date(d).getMonth() + 1;
  return m >= 2 && m <= 8 ? 2 : 1;
}
function getScheduleStatus(entries: Schedule[], classId: number): { status: ScheduleStatus; timeFrom?: string; timeTo?: string } {
  const today = todayDow();
  const now = nowTime();
  const todayEntries = entries.filter(e => e.classId === classId && e.dayOfWeek === today);
  if (todayEntries.length === 0) return { status: "no_schedule" };
  const active = todayEntries.find(e => e.timeFrom <= now && e.timeTo >= now);
  if (active) return { status: "active", timeFrom: active.timeFrom, timeTo: active.timeTo };
  const upcoming = todayEntries.filter(e => e.timeFrom > now).sort((a,b) => a.timeFrom.localeCompare(b.timeFrom))[0];
  if (upcoming) return { status: "upcoming", timeFrom: upcoming.timeFrom, timeTo: upcoming.timeTo };
  const past = todayEntries.filter(e => e.timeTo < now).sort((a,b) => b.timeTo.localeCompare(a.timeTo))[0];
  if (past) return { status: "past", timeFrom: past.timeFrom, timeTo: past.timeTo };
  return { status: "no_schedule" };
}

/* ─── date formatter ──────────────────────────────────── */
function fmtDate(d: string | Date | null | undefined): string {
  if (!d) return "—";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("bg-BG", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/* ─── helpers ─────────────────────────────────────────── */
async function apiFetch(url: string, method = "DELETE") {
  const res = await fetch(url, { method, credentials: "include" });
  if (!res.ok) throw new Error("Грешка при изтриване");
  return res.json();
}
const delGrade   = (id: number) => apiFetch(`/api/grades/${id}`);
const delAbsence = (id: number) => apiFetch(`/api/absences/${id}`);
const delRemark  = (id: number) => apiFetch(`/api/remarks/${id}`);
const delTheme   = (id: number) => apiFetch(`/api/themes/${id}`);

/* ─── colours ─────────────────────────────────────────── */
const GC: Record<number, { bg: string; text: string }> = {
  2: { bg: "#dc3545", text: "white" },
  3: { bg: "#fd7e14", text: "white" },
  4: { bg: "#ffc107", text: "#212529" },
  5: { bg: "#0d9fdb", text: "white" },
  6: { bg: "#198754", text: "white" },
};

/* ─── absence buttons ─────────────────────────────────── */
type AbsenceType = "неуважително" | "закъснение" | "уважително" | null;
const ABSENCE_BTNS = [
  { key: null as AbsenceType,             label: "Присъства",     bg: "#0d9fdb" },
  { key: "неуважително" as AbsenceType,  label: "Неуважително",  bg: "#dc3545" },
  { key: "закъснение"   as AbsenceType,  label: "Закъснение",    bg: "#fd7e14" },
  { key: "уважително"   as AbsenceType,  label: "Уважително",    bg: "#198754" },
];

/* ─── predefined themes ───────────────────────────────── */
const THEMES_5 = [
  "— Входно ниво —",
  "Входно ниво — преговор от 4. клас",
  "Преговор: Естествени числа",
  "Преговор: Действия с естествени числа",
  "Преговор: Геометрични фигури",
  "— Делимост —",
  "Делители и кратни на естествено число",
  "Признаци за делимост с 2, 5 и 10",
  "Признаци за делимост с 3 и 9",
  "Прости и съставни числа",
  "Разлагане на съставно число на прости множители",
  "Най-голям общ делител (НОД)",
  "Намиране на НОД — упражнение",
  "Най-малко общо кратно (НОК)",
  "Намиране на НОК — упражнение",
  "Упражнение: НОД и НОК",
  "Обобщение — Делимост",
  "Контролна работа — Делимост",
  "— Обикновени дроби —",
  "Понятие за дроб. Числител и знаменател",
  "Основно свойство на дробта",
  "Съкращаване на дроби",
  "Разширяване на дроби",
  "Привеждане на дроби към общ знаменател",
  "Сравняване на дроби",
  "Събиране на дроби с еднакви знаменатели",
  "Изваждане на дроби с еднакви знаменатели",
  "Събиране и изваждане на дроби с различни знаменатели",
  "Смесени числа",
  "Умножение на дроби",
  "Деление на дроби",
  "Обобщение — Обикновени дроби",
  "Контролна работа — Обикновени дроби",
  "— Десетични дроби —",
  "Понятие за десетична дроб",
  "Сравняване на десетични дроби",
  "Събиране на десетични дроби",
  "Изваждане на десетични дроби",
  "Умножение на десетична дроб",
  "Деление на десетична дроб",
  "Процент",
  "Обобщение — Десетични дроби",
  "Контролна работа — Десетични дроби",
  "— Геометрия —",
  "Ъгли — видове и измерване",
  "Триъгълник — видове и свойства",
  "Четириъгълник",
  "Правоъгълник — периметър и лице",
  "— Общи —",
  "Упражнение",
  "Обобщение",
  "Контролна работа",
  "Изпитване (устно)",
  "Изпитване (писмено)",
  "Преговор",
  "Годишен преговор",
];

const THEMES_6 = [
  "— Начален преговор —",
  "Начален преговор — материал от 5. клас",
  "— Делимост —",
  "Делители и кратни на естествено число",
  "Признаци за делимост на 2, 3 и 5",
  "Прости и съставни числа",
  "НОД — Най-голям общ делител",
  "НОК — Най-малко общо кратно",
  "Контролна работа — Делимост",
  "— Дроби —",
  "Обикновени дроби — преговор",
  "Събиране и изваждане на дроби",
  "Умножение на дроби",
  "Деление на дроби",
  "Десетични дроби — преговор",
  "Процент",
  "Контролна работа — Дроби",
  "— Рационални числа —",
  "Отрицателни числа",
  "Числова ос. Модул на число",
  "Сравняване на рационални числа",
  "Събиране на рационални числа",
  "Изваждане на рационални числа",
  "Умножение на рационални числа",
  "Деление на рационални числа",
  "Ред на действията с рационални числа",
  "Контролна работа — Рационални числа",
  "— Уравнения и неравенства —",
  "Линейни уравнения с едно неизвестно",
  "Решаване на линейни уравнения",
  "Задачи с уравнения",
  "Линейни неравенства",
  "Контролна работа — Уравнения",
  "— Геометрия —",
  "Ъгли — видове и измерване",
  "Триъгълник — видове и свойства",
  "Лице на триъгълник",
  "Четириъгълници — видове",
  "Лице на правоъгълник и успоредник",
  "Лице на трапец",
  "Лице на ромб",
  "Кръг и окръжност",
  "Контролна работа — Геометрия",
  "— Вероятности и статистика —",
  "Събиране и представяне на данни",
  "Таблици и диаграми",
  "Средноаритметично",
  "Вероятност на събитие",
  "— Общи —",
  "Годишен преговор",
  "Упражнение",
  "Обобщение",
  "Контролна работа",
  "Изпитване (устно)",
  "Изпитване (писмено)",
  "Преговор",
];

type Tab = "grades" | "absences" | "remarks" | "themes" | "view";

export default function ClassDetails() {
  const [, params] = useRoute("/classes/:id");
  const classId = params?.id ? parseInt(params.id) : undefined;

  const { data: classes } = useClasses();
  const { data: subjects = [] } = useSubjects();
  const currentSession = getSession();
  const mathSubjectId = subjects.find((subject) => subject.name.trim().toLocaleLowerCase("bg-BG") === "математика")?.id ?? 1;
  const allowedSubjectIds = currentSession?.role === "teacher" && Array.isArray(currentSession.subjectIds) && currentSession.subjectIds.length > 0
    ? currentSession.subjectIds
    : [mathSubjectId];
  const currentClass = classes?.find((c) => c.id === classId);
  const { data: students, isLoading } = useStudents(classId);
  const [activeSubjectId, setActiveSubjectId] = useState<number>(() =>
    currentSession?.role === "teacher" && currentSession.activeSubjectId
      ? currentSession.activeSubjectId
      : mathSubjectId,
  );
  const effectiveSubjectId = allowedSubjectIds.includes(activeSubjectId)
    ? activeSubjectId
    : allowedSubjectIds[0] ?? mathSubjectId;
  const activeSubjectName = subjects.find((subject) => subject.id === effectiveSubjectId)?.name ?? "Предмет";
  const { data: themes } = useThemes(classId, effectiveSubjectId);
  const { data: grades } = useGrades(undefined, effectiveSubjectId);
  const { data: absences } = useAbsences(undefined, effectiveSubjectId);
  const { data: remarks } = useRemarks(undefined, effectiveSubjectId);
  const { data: allSchedule = [] } = useQuery<Schedule[]>({ queryKey: ["/api/schedule"] });

  const createGradeMutation   = useCreateGrade();
  const createThemeMutation   = useCreateTheme();
  const createRemarkMutation  = useCreateRemark();
  const createAbsenceMutation = useCreateAbsence();
  const createStudentMutation = useCreateStudent();
  const updateStudentMutation = useUpdateStudent();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<Tab>("grades");
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [studentForm, setStudentForm] = useState({ firstName: "", lastName: "", number: "", isSen: false });
  const [isEditNamesOpen, setIsEditNamesOpen] = useState(false);
  const [editStudentId, setEditStudentId] = useState<number | null>(null);
  const [editStudentForm, setEditStudentForm] = useState({ firstName: "", lastName: "" });
  const [selectedGradeDetail, setSelectedGradeDetail] = useState<{ id: number; value: number; type: string; comment: string | null } | null>(null);

  // Grades
  const [showGradeEntry, setShowGradeEntry] = useState(false);
  const [gradesInput, setGradesInput] = useState<{ [sId: number]: { value: number; comment: string } }>({});
  const [gradesDate, setGradesDate] = useState(new Date().toISOString().split("T")[0]);
  const [gradesType, setGradesType] = useState("Текуща оценка");
  const [gradesVid, setGradesVid] = useState("");
  const [gradesSrok, setGradesSrok] = useState("2 срок");
  const [showRemarkEntry, setShowRemarkEntry] = useState(false);
  const [viewSubTab, setViewSubTab] = useState<"grades" | "absences">("grades");
  const [remarkKind, setRemarkKind] = useState<"remark" | "praise">("remark");

  // Absences
  const [absencesInput, setAbsencesInput] = useState<{ [sId: number]: AbsenceType }>({});
  const [absencesDate, setAbsencesDate] = useState(new Date().toISOString().split("T")[0]);
  const [absencesInit, setAbsencesInit] = useState(false);
  const [overrideAbsences, setOverrideAbsences] = useState(false);

  // Remarks
  const [remarksInput, setRemarksInput] = useState<{ [sId: number]: string }>({});

  // Themes
  const [newTheme, setNewTheme] = useState("");
  const [predefinedGrade, setPredefinedGrade] = useState<"5" | "6">("5");
  const [selectedPredefined, setSelectedPredefined] = useState("");

  const sorted = students?.slice().sort((a, b) => a.number - b.number) ?? [];
  const sg = (sId: number) => grades?.filter((g) => g.studentId === sId) ?? [];
  const sa = (sId: number) => absences?.filter((a) => a.studentId === sId) ?? [];
  const sr = (sId: number) => remarks?.filter((r) => r.studentId === sId) ?? [];

  const initAbsences = () => {
    if (!absencesInit && sorted.length) {
      const init: { [sId: number]: AbsenceType } = {};
      sorted.forEach((s) => { init[s.id] = null; });
      setAbsencesInput(init);
      setAbsencesInit(true);
    }
  };

  /* ── save handlers ── */
  const saveGrades = async () => {
    let n = 0;
    try {
      for (const k in gradesInput) {
        const g = gradesInput[+k];
        if (g?.value) {
          const evalType = gradesSrok;
          const vidPrefix = gradesType === "Текуща оценка" && gradesVid ? gradesVid : "";
          const finalComment = vidPrefix ? (g.comment ? `${vidPrefix} — ${g.comment}` : vidPrefix) : (g.comment || undefined);
          const result = await createGradeMutation.mutateAsync({ studentId: +k, subjectId: effectiveSubjectId, value: g.value, type: gradesType, evaluationType: evalType, comment: finalComment || undefined, date: new Date(gradesDate) });
          if (result.addedToSupport) {
            const student = sorted.find((item) => item.id === +k);
            toast({
              title: "Ученикът е добавен и в „Клас подкрепа“",
              description: `${student ? `${student.firstName} ${student.lastName}` : "Ученикът"} остава в ${result.originalClassName ?? currentClass?.name ?? "първоначалния клас"}.`,
            });
          }
          n++;
        }
      }
      setGradesInput({});
      setShowGradeEntry(false);
      toast({ title: "Успех", description: `${n} оценка(и) запазена(и).` });
    } catch (e: any) { toast({ title: "Грешка", description: e.message, variant: "destructive" }); }
  };

  const saveAbsences = async () => {
    let n = 0;
    try {
      for (const k in absencesInput) {
        const t = absencesInput[+k];
        if (t === null) continue;
        await createAbsenceMutation.mutateAsync({ studentId: +k, subjectId: effectiveSubjectId, value: t === "закъснение" ? "1/3" : "1", isExcused: t === "уважително", date: new Date(absencesDate) });
        n++;
      }
      setAbsencesInput({}); setAbsencesInit(false);
      toast({ title: "Успех", description: `${n} отсъствие(я) запазена(и).` });
    } catch (e: any) { toast({ title: "Грешка", description: e.message, variant: "destructive" }); }
  };

  const saveRemarks = async () => {
    let n = 0;
    try {
      for (const k in remarksInput) {
        const t = remarksInput[+k];
        if (t?.trim()) { await createRemarkMutation.mutateAsync({ studentId: +k, subjectId: effectiveSubjectId, content: t, kind: remarkKind }); n++; }
      }
      setRemarksInput({});
      setShowRemarkEntry(false);
      toast({ title: "Успех", description: `${n} отзив(а) запазен(и).` });
    } catch (e: any) { toast({ title: "Грешка", description: e.message, variant: "destructive" }); }
  };

  const saveTheme = async (title: string) => {
    if (!classId || !title.trim()) return;
    try {
      await createThemeMutation.mutateAsync({ classId, subjectId: effectiveSubjectId, title });
      setNewTheme(""); setSelectedPredefined("");
      toast({ title: "Успех", description: "Темата е добавена." });
    } catch (e: any) { toast({ title: "Грешка", description: e.message, variant: "destructive" }); }
  };

  /* ── delete with invalidation ── */
  const doDelete = async (fn: () => Promise<any>, keys: string[], msg: string) => {
    try {
      await fn();
      keys.forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
      toast({ title: "Изтрито", description: msg });
    } catch (e: any) { toast({ title: "Грешка", description: e.message, variant: "destructive" }); }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classId || !studentForm.firstName || !studentForm.lastName || !studentForm.number) return;
    try {
      await createStudentMutation.mutateAsync({ firstName: studentForm.firstName, lastName: studentForm.lastName, number: parseInt(studentForm.number), classId, isSen: studentForm.isSen });
      setStudentForm({ firstName: "", lastName: "", number: "", isSen: false });
      setIsAddStudentOpen(false);
      toast({ title: "Успех", description: "Ученикът е добавен." });
    } catch (e: any) { toast({ title: "Грешка", description: e.message, variant: "destructive" }); }
  };

  const handleEditStudentNames = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editStudentId || !editStudentForm.firstName.trim() || !editStudentForm.lastName.trim()) return;
    try {
      await updateStudentMutation.mutateAsync({
        id: editStudentId,
        firstName: editStudentForm.firstName.trim(),
        lastName: editStudentForm.lastName.trim(),
      });
      setIsEditNamesOpen(false);
      setEditStudentId(null);
      toast({ title: "Успех", description: "Името е обновено." });
    } catch (e: any) {
      toast({ title: "Грешка", description: e.message, variant: "destructive" });
    }
  };

  const handleSubjectChange = (subjectId: number) => {
    setActiveSubjectId(subjectId);
    const session = getSession();
    if (session?.role === "teacher") saveSession({ ...session, activeSubjectId: subjectId });
  };

  if (!classId) return <div>Невалиден клас</div>;
  if (isLoading) return <div className="p-8 text-center text-gray-400 text-sm">Зареждане...</div>;

  const pendingGrades  = Object.values(gradesInput).filter((g) => g?.value).length;
  const pendingAbsences = absencesInit ? Object.keys(absencesInput).length : 0;
  const pendingRemarks = Object.values(remarksInput).filter((r) => r?.trim()).length;
  const hasPending = (activeTab === "grades" && pendingGrades > 0) || (activeTab === "absences" && pendingAbsences > 0) || (activeTab === "remarks" && pendingRemarks > 0);

  const tabs: { key: Tab; label: string; icon?: React.ReactNode }[] = [
    { key: "grades",   label: "Оценки" },
    { key: "absences", label: "Отсъствия" },
    { key: "remarks",  label: "Отзиви" },
    { key: "themes",   label: "Теми" },
    { key: "view",     label: "Преглед", icon: <Eye className="w-3.5 h-3.5 inline mr-1" /> },
  ];

  const predefinedList = predefinedGrade === "5" ? THEMES_5 : THEMES_6;

  // Schedule protection for absences
  const schedInfo = classId ? getScheduleStatus(allSchedule, classId) : { status: "no_schedule" as ScheduleStatus };
  const todayStr = new Date().toISOString().split("T")[0];
  const isDateToday = absencesDate === todayStr;
  const isBlocked = isDateToday && schedInfo.status === "upcoming" && !overrideAbsences;

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-sm text-[#1a3a6a]">
        <Link href="/" className="hover:underline font-medium">Дневници</Link>
        <span className="text-gray-400">/</span>
        <span className="font-medium">{currentClass?.name ?? "..."}</span>
      </div>

      {/* Header */}
      <div className="bg-white rounded-lg border border-gray-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-base font-bold text-[#1a3a6a]">Въвеждане на данни — {currentClass?.name ?? "..."}</h1>
          {currentClass?.isSupport && <span className="rounded bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-700">Защитен клас</span>}
          <span className="hidden sm:inline text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded">{activeSubjectName}</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {allowedSubjectIds.length > 1 && (
            <select
              value={effectiveSubjectId}
              onChange={(event) => handleSubjectChange(Number(event.target.value))}
              aria-label="Избери предмет"
              className="rounded border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-700"
            >
              {subjects.filter((subject) => allowedSubjectIds.includes(subject.id)).map((subject) => (
                <option key={subject.id} value={subject.id}>{subject.name}</option>
              ))}
            </select>
          )}
          {hasPending && (
            <button onClick={() => { if (activeTab === "grades") saveGrades(); else if (activeTab === "absences") saveAbsences(); else saveRemarks(); }}
              disabled={createGradeMutation.isPending || createAbsenceMutation.isPending || createRemarkMutation.isPending}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-[#1a3a6a] text-white text-sm font-medium rounded hover:bg-[#162f57] transition-colors disabled:opacity-60"
              data-testid="button-save">
              <Check className="w-3.5 h-3.5" /> Запази
            </button>
          )}
          <Link href="/"><button className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 text-gray-600 text-sm rounded hover:bg-gray-50 transition-colors"><ChevronLeft className="w-3.5 h-3.5" /> Назад</button></Link>
          <button onClick={() => setIsAddStudentOpen(true)} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-gray-300 text-gray-600 text-sm rounded hover:bg-gray-50 transition-colors" data-testid="button-add-student"><Plus className="w-3.5 h-3.5" /> Ученик</button>
          <button onClick={() => { setEditStudentId(null); setEditStudentForm({ firstName: "", lastName: "" }); setIsEditNamesOpen(true); }} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-gray-300 text-gray-600 text-sm rounded hover:bg-gray-50 transition-colors">
            Редактирай имена
          </button>
          <button className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors" title="Настройки"><Settings className="w-4 h-4" /></button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 bg-white rounded-t-lg overflow-x-auto">
        {tabs.map((tab) => (
          <button key={tab.key} onClick={() => { setActiveTab(tab.key); if (tab.key === "absences") initAbsences(); }}
            data-testid={`tab-${tab.key}`}
            className={`px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${activeTab === tab.key ? "border-[#1a3a6a] text-[#1a3a6a] bg-blue-50/50" : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"}`}>
            {tab.icon}{tab.label}
          </button>
        ))}
      </div>

      {/* ═══════════════ GRADES TAB ═══════════════ */}
      {activeTab === "grades" && (
        <div className="bg-white rounded-b-lg border border-t-0 border-gray-200 overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
            <span className="text-sm font-semibold text-[#1a3a6a]">Оценки по {activeSubjectName}</span>
            <button onClick={() => { setShowGradeEntry(!showGradeEntry); setGradesInput({}); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded transition-colors ${showGradeEntry ? "bg-gray-200 text-gray-700 hover:bg-gray-300" : "bg-[#1a3a6a] text-white hover:bg-[#162f57]"}`}>
              <Plus className="w-3.5 h-3.5" /> {showGradeEntry ? "Затвори" : "Въведи оценка"}
            </button>
          </div>

          {/* ── Entry form (collapsible) ── */}
          {showGradeEntry && (
            <div className="border-b border-blue-100 bg-blue-50/40">
              {/* Controls */}
              <div className="px-4 py-3 flex flex-wrap gap-3 items-center border-b border-blue-100">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-gray-600">Тип</label>
                  <select value={gradesType} onChange={(e) => setGradesType(e.target.value)}
                    className="text-sm border border-gray-300 rounded px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-[#1a3a6a]">
                    <option>Текуща оценка</option><option>Срочна оценка</option><option>Годишна оценка</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-gray-600">Срок</label>
                  <select value={gradesSrok} onChange={(e) => setGradesSrok(e.target.value)}
                    className="text-sm border border-[#1a3a6a] rounded px-2 py-1 bg-white font-medium text-[#1a3a6a] focus:outline-none focus:ring-1 focus:ring-[#1a3a6a]">
                    <option>1 срок</option><option>2 срок</option>
                  </select>
                </div>
                {gradesType === "Текуща оценка" && (
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-medium text-gray-600">Вид</label>
                    <select value={gradesVid} onChange={(e) => setGradesVid(e.target.value)}
                      className="text-sm border border-gray-300 rounded px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-[#1a3a6a]">
                      <option value="">— без вид —</option>
                      <option>Контролно</option><option>Входно ниво</option><option>Изходно ниво</option>
                      <option>Класна работа 1</option><option>Класна работа 2</option>
                      <option>Контролно</option><option>Входно ниво</option><option>Писмено изпитване</option><option>Устно изпитване</option><option>Смарт тест</option><option>Домашна работа</option>
                    </select>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-gray-600">Дата</label>
                  <input type="date" value={gradesDate} onChange={(e) => setGradesDate(e.target.value)}
                    className="text-sm border border-gray-300 rounded px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-[#1a3a6a]" />
                </div>
                <div className="flex items-center gap-1 ml-auto">
                  <span className="text-xs text-gray-500 mr-1">Всички:</span>
                  {[2,3,4,5,6].map((g) => (
                    <button key={g} onClick={() => { const n: typeof gradesInput = {}; sorted.forEach((s) => { n[s.id] = { value: g, comment: gradesInput[s.id]?.comment || "" }; }); setGradesInput(n); }}
                      style={{ background: GC[g].bg, color: GC[g].text }} className="w-7 h-7 rounded text-xs font-bold hover:opacity-85 transition-opacity">{g}</button>
                  ))}
                  <button onClick={() => setGradesInput({})} className="ml-1 px-2 h-7 rounded text-xs bg-gray-200 text-gray-600 hover:bg-gray-300 transition-colors">✕</button>
                </div>
              </div>
              {/* Per-student rows */}
              {sorted.length === 0 ? (
                <div className="p-6 text-center text-gray-400 text-sm">Няма ученици.</div>
              ) : (
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-blue-100">
                    {sorted.map((s) => {
                      const sel = gradesInput[s.id]?.value;
                      return (
                        <Fragment key={s.id}>
                          <tr className={sel ? "bg-blue-100/40" : "hover:bg-blue-50/30"}>
                            <td className="px-4 py-2.5 w-1/3">
                              <div className="flex items-center gap-1.5">
                                <span className="text-gray-400 text-xs">{s.number}.</span>
                          <span className="font-medium text-gray-800 text-sm">{s.firstName} {s.lastName}</span>
                          {s.supportOriginalClassName && <span className="rounded bg-purple-50 px-1 py-0.5 text-[9px] text-purple-700">от {s.supportOriginalClassName}</span>}
                                {s.isSen && <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold bg-purple-100 text-purple-700 px-1 py-0.5 rounded-sm"><HeartPulse className="w-2.5 h-2.5" />СОП</span>}
                              </div>
                            </td>
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-1">
                                <button onClick={() => { const n={...gradesInput}; delete n[s.id]; setGradesInput(n); }}
                                  className={`w-7 h-7 border-2 rounded flex items-center justify-center transition-colors ${!sel ? "border-[#0d9fdb] bg-blue-50" : "border-gray-300 bg-white hover:border-gray-400"}`} />
                                {[2,3,4,5,6].map((g) => (
                                  <button key={g} onClick={() => setGradesInput({...gradesInput, [s.id]: { value: g, comment: gradesInput[s.id]?.comment || "" }})}
                                    style={{ background: GC[g].bg, color: GC[g].text, outline: sel===g ? "2px solid white" : "none", boxShadow: sel===g ? `0 0 0 3px ${GC[g].bg}` : "none" }}
                                    className="w-7 h-7 rounded text-xs font-bold transition-all hover:opacity-90">{g}</button>
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-2.5 hidden sm:table-cell">
                              {sel ? <input type="text" value={gradesInput[s.id]?.comment || ""} onChange={(e) => setGradesInput({...gradesInput, [s.id]: {...gradesInput[s.id], comment: e.target.value}})} placeholder="Коментар..." className="w-full border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-[#1a3a6a]" /> : <span className="text-gray-300 text-xs">—</span>}
                            </td>
                          </tr>
                          {sel && (
                            <tr className="sm:hidden bg-blue-50/40">
                              <td colSpan={2} className="px-4 pb-2 pt-0">
                                <input type="text" value={gradesInput[s.id]?.comment || ""} onChange={(e) => setGradesInput({...gradesInput, [s.id]: {...gradesInput[s.id], comment: e.target.value}})} placeholder="Коментар..." className="w-full border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-[#1a3a6a]" />
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              )}
              {/* Save */}
              {Object.values(gradesInput).some(g => g?.value) && (
                <div className="px-4 py-3 border-t border-blue-100 flex justify-end gap-2">
                  <button onClick={() => setGradesInput({})} className="px-3 py-1.5 text-sm text-gray-600 border border-gray-300 rounded hover:bg-gray-50 transition-colors">Изчисти</button>
                  <button onClick={saveGrades} disabled={createGradeMutation.isPending}
                    className="flex items-center gap-1.5 px-4 py-1.5 bg-[#1a3a6a] text-white text-sm rounded hover:bg-[#162f57] transition-colors disabled:opacity-60">
                    <Check className="w-3.5 h-3.5" /> Запази ({Object.values(gradesInput).filter(g => g?.value).length})
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ── Grade grid view (hidden when entry form is open) ── */}
          {!showGradeEntry && sorted.length === 0 && (
            <div className="p-8 text-center text-gray-400 text-sm">Няма ученици. <button onClick={() => setIsAddStudentOpen(true)} className="text-[#1a3a6a] underline">Добавете ученик</button></div>
          )}
          {!showGradeEntry && sorted.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-[#1a3a6a] text-white text-xs">
                    <th className="px-3 py-2 text-left font-semibold">Ученик</th>
                    <th className="px-3 py-2 text-center font-semibold border-l border-white/20" colSpan={2}>ПЪРВИ СРОК</th>
                    <th className="px-3 py-2 text-center font-semibold border-l border-white/20" colSpan={2}>ВТОРИ СРОК</th>
                    <th className="px-3 py-2 text-center font-semibold border-l border-white/20">ГОДИШНА</th>
                  </tr>
                  <tr className="bg-[#1a3a6a]/80 text-white/80 text-[10px]">
                    <th className="px-3 py-1"></th>
                    <th className="px-3 py-1 text-center border-l border-white/20 font-medium">Текущи</th>
                    <th className="px-3 py-1 text-center border-l border-white/10 font-medium">Срочна</th>
                    <th className="px-3 py-1 text-center border-l border-white/20 font-medium">Текущи</th>
                    <th className="px-3 py-1 text-center border-l border-white/10 font-medium">Срочна</th>
                    <th className="px-3 py-1 border-l border-white/20"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {sorted.map((s) => {
                    const sG = sg(s.id);
                    const cols = [
                      sG.filter(g => g.type === "Текуща оценка" && getSrokT(g) === 1),
                      sG.filter(g => g.type === "Срочна оценка" && getSrokT(g) === 1),
                      sG.filter(g => g.type === "Текуща оценка" && getSrokT(g) === 2),
                      sG.filter(g => g.type === "Срочна оценка" && getSrokT(g) === 2),
                      sG.filter(g => g.type === "Годишна оценка"),
                    ];
                    return (
                      <tr key={s.id} className="align-top hover:bg-gray-50/50">
                        <td className="px-3 py-2 whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <span className="text-gray-400 text-xs">{s.number}.</span>
                          <span className="font-medium text-gray-800 text-xs">{s.firstName} {s.lastName}</span>
                          {s.supportOriginalClassName && <span className="rounded bg-purple-50 px-1 py-0.5 text-[9px] text-purple-700">от {s.supportOriginalClassName}</span>}
                            {s.isSen && <span className="text-[9px] font-bold bg-purple-100 text-purple-700 px-1 rounded">СОП</span>}
                          </div>
                        </td>
                        {cols.map((cell, ci) => (
                          <td key={ci} className={`px-2 py-2 border-l border-gray-100`}>
                            {cell.length === 0 ? <span className="text-gray-200 text-xs">—</span> : (
                              <div className="flex flex-wrap gap-1">
                                {cell.map(g => (
                                  <div key={g.id} className="group relative">
                                    <button
                                      onClick={() => setSelectedGradeDetail(selectedGradeDetail?.id === g.id ? null : { id: g.id, value: g.value, type: g.type, comment: g.comment ?? null })}
                                      style={{ background: GC[g.value as keyof typeof GC]?.bg, color: GC[g.value as keyof typeof GC]?.text }}
                                      className={`w-7 h-7 rounded font-bold text-sm flex items-center justify-center transition-all hover:opacity-80 ${selectedGradeDetail?.id === g.id ? "ring-2 ring-offset-1 ring-[#1a3a6a]" : ""}`}>
                                      {g.value}
                                    </button>
                                    <button onClick={() => doDelete(() => delGrade(g.id), ["/api/grades"], "Оценката е изтрита.")}
                                      className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] leading-none flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                      ×
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {/* Detail panel for selected grade */}
          {selectedGradeDetail && (() => {
            const g = grades?.find(x => x.id === selectedGradeDetail.id);
            if (!g) return null;
            return (
              <div className="mx-4 my-3 bg-[#1a3a6a]/5 border border-[#1a3a6a]/20 rounded-lg px-4 py-3 flex items-start gap-3">
                <span style={{ background: GC[g.value as keyof typeof GC]?.bg, color: GC[g.value as keyof typeof GC]?.text }}
                  className="w-9 h-9 rounded font-bold text-base flex items-center justify-center shrink-0">{g.value}</span>
                <div className="flex-1 text-xs space-y-0.5">
                  <div><span className="text-gray-400">Тип: </span><span className="font-medium">{g.type}</span></div>
                  {g.evaluationType && g.evaluationType !== "Текуща" && <div><span className="text-gray-400">Срок/Вид: </span><span className="font-semibold text-[#1a3a6a]">{g.evaluationType}</span></div>}
                  <div><span className="text-gray-400">Дата: </span><span className="font-medium">{fmtDate(g.date)}</span></div>
                  {g.comment && <div><span className="text-gray-400">Коментар: </span><span>{g.comment}</span></div>}
                </div>
                <button onClick={() => setSelectedGradeDetail(null)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
              </div>
            );
          })()}
        </div>
      )}

      {/* ═══════════════ ABSENCES TAB ═══════════════ */}
      {activeTab === "absences" && (
        <div className="bg-white rounded-b-lg border border-t-0 border-gray-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 flex items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-gray-600">Дата</label>
              <input type="date" value={absencesDate} onChange={(e) => setAbsencesDate(e.target.value)}
                className="text-sm border border-gray-300 rounded px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-[#1a3a6a]" />
            </div>
            {!absencesInit && <button onClick={initAbsences} className="px-3 py-1.5 bg-[#1a3a6a] text-white text-sm rounded hover:bg-[#162f57] transition-colors">Започни въвеждане</button>}
          </div>
          {/* Schedule status banner */}
          {isDateToday && allSchedule.length > 0 && (
            <div className={`mx-4 mt-3 flex items-start gap-2 rounded px-3 py-2 text-xs border ${
              schedInfo.status === "active" ? "bg-green-50 border-green-200 text-green-800" :
              schedInfo.status === "upcoming" ? "bg-amber-50 border-amber-200 text-amber-800" :
              schedInfo.status === "past" ? "bg-gray-50 border-gray-200 text-gray-600" :
              "bg-blue-50 border-blue-200 text-blue-700"
            }`}>
              {schedInfo.status === "active" && <><Clock className="w-3.5 h-3.5 mt-0.5 shrink-0" /><span>Часът тече — {schedInfo.timeFrom}–{schedInfo.timeTo}</span></>}
              {schedInfo.status === "upcoming" && (
                <>
                  <ShieldAlert className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <span className="font-semibold">Часът не е започнал</span> — започва в {schedInfo.timeFrom}
                    {!overrideAbsences && (
                      <button onClick={() => setOverrideAbsences(true)}
                        className="ml-2 underline font-medium hover:opacity-75 transition-opacity">
                        Въпреки това
                      </button>
                    )}
                    {overrideAbsences && <span className="ml-2 opacity-60">(защитата е изключена)</span>}
                  </div>
                </>
              )}
              {schedInfo.status === "past" && <><Clock className="w-3.5 h-3.5 mt-0.5 shrink-0" /><span>Часът приключи в {schedInfo.timeTo}</span></>}
              {schedInfo.status === "no_schedule" && <><Info className="w-3.5 h-3.5 mt-0.5 shrink-0" /><span>Няма зададен час за днес</span></>}
            </div>
          )}
          <div className="mx-4 mt-2 flex items-start gap-2 bg-blue-50 border border-blue-200 rounded px-3 py-2 text-xs text-blue-700">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span>Изберете статус за всеки ученик. „Присъства" не записва отсъствие.</span>
          </div>
          {sorted.length === 0 ? <div className="p-8 text-center text-gray-400 text-sm">Няма ученици.</div> : (
            <table className="w-full text-sm mt-3">
              <thead><tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-100 bg-gray-50/50">
                <th className="px-4 py-2 w-1/3">Ученик</th>
                <th className="px-4 py-2">Отсъствие</th>
                <th className="px-4 py-2 hidden md:table-cell">Общо</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-100">
                {sorted.map((s) => {
                  const choice = absencesInit ? absencesInput[s.id] : undefined;
                  return (
                    <tr key={s.id} className={choice && absencesInit ? "bg-orange-50/30" : "hover:bg-gray-50/50"}>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-gray-400 text-xs">{s.number}.</span>
                          <span className="font-medium text-gray-800">{s.firstName} {s.lastName}</span>
                          {s.supportOriginalClassName && <span className="rounded bg-purple-50 px-1 py-0.5 text-[9px] text-purple-700">от {s.supportOriginalClassName}</span>}
                          {s.isSen && <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold bg-purple-100 text-purple-700 px-1 py-0.5 rounded-sm"><HeartPulse className="w-2.5 h-2.5" />СОП</span>}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {ABSENCE_BTNS.map(({ key, label, bg }) => {
                            const active = absencesInit && absencesInput[s.id] === key;
                            return (
                              <button key={label} onClick={() => { if (!absencesInit) initAbsences(); setAbsencesInput((p) => ({...p, [s.id]: key})); }}
                                style={active ? { background: bg, color: "white", borderColor: bg } : {}}
                                className={`px-3 py-1 rounded text-xs font-medium border transition-all ${active ? "font-semibold" : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"}`}>
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 hidden md:table-cell text-xs text-gray-500">
                        {sa(s.id).length === 0 ? <span className="text-gray-300">—</span> : <span>{sa(s.id).filter(a=>!a.isExcused).length} неизв. / {sa(s.id).filter(a=>a.isExcused).length} изв.</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {absencesInit && pendingAbsences > 0 && (
            <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-end gap-3">
              {isBlocked && (
                <span className="flex items-center gap-1 text-xs text-amber-600">
                  <AlertTriangle className="w-3.5 h-3.5" /> Часът не е започнал
                </span>
              )}
              <button onClick={saveAbsences} disabled={createAbsenceMutation.isPending || isBlocked}
                className="flex items-center gap-1.5 px-4 py-1.5 bg-[#1a3a6a] text-white text-sm rounded hover:bg-[#162f57] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                <Check className="w-3.5 h-3.5" /> Запази отсъствията
              </button>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════ REMARKS TAB ═══════════════ */}
      {activeTab === "remarks" && (
        <div className="bg-white rounded-b-lg border border-t-0 border-gray-200 overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
            <span className="text-sm font-semibold text-[#1a3a6a]">Отзиви по {activeSubjectName}</span>
            <button onClick={() => { setShowRemarkEntry(!showRemarkEntry); setRemarksInput({}); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded transition-colors ${showRemarkEntry ? "bg-gray-200 text-gray-700 hover:bg-gray-300" : "bg-[#1a3a6a] text-white hover:bg-[#162f57]"}`}>
              <Plus className="w-3.5 h-3.5" /> {showRemarkEntry ? "Затвори" : "Въведи отзив"}
            </button>
          </div>

          {/* ── Entry form (collapsible) ── */}
          {showRemarkEntry && (
            <div className="border-b border-amber-100 bg-amber-50/30">
              <div className="flex items-center gap-2 border-b border-amber-100 px-4 py-3">
                <span className="text-xs font-medium text-gray-600">Вид отзив:</span>
                <button type="button" onClick={() => setRemarkKind("remark")} className={`rounded px-3 py-1.5 text-xs font-medium ${remarkKind === "remark" ? "bg-amber-600 text-white" : "border border-amber-200 bg-white text-gray-700"}`}>Забележка</button>
                <button type="button" onClick={() => setRemarkKind("praise")} className={`rounded px-3 py-1.5 text-xs font-medium ${remarkKind === "praise" ? "bg-green-600 text-white" : "border border-green-200 bg-white text-gray-700"}`}>Похвала</button>
              </div>
              {sorted.length === 0 ? (
                <div className="p-6 text-center text-gray-400 text-sm">Няма ученици.</div>
              ) : (
                <div className="divide-y divide-amber-100">
                  {sorted.map((s) => (
                    <div key={s.id} className="px-4 py-2.5">
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <span className="text-gray-400 text-xs">{s.number}.</span>
                        <span className="font-medium text-sm text-gray-800">{s.firstName} {s.lastName}</span>
                        {s.supportOriginalClassName && <span className="rounded bg-purple-50 px-1 py-0.5 text-[9px] text-purple-700">от {s.supportOriginalClassName}</span>}
                        {s.isSen && <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold bg-purple-100 text-purple-700 px-1 py-0.5 rounded-sm"><HeartPulse className="w-2.5 h-2.5" />СОП</span>}
                      </div>
                      <textarea value={remarksInput[s.id] || ""} onChange={(e) => setRemarksInput({...remarksInput, [s.id]: e.target.value})}
                        placeholder={remarkKind === "praise" ? "Напишете похвала..." : "Напишете забележка..."} rows={2}
                        className={`w-full rounded border px-2 py-1.5 text-xs resize-none focus:outline-none focus:ring-1 bg-white ${remarkKind === "praise" ? "border-green-200 focus:ring-green-400" : "border-amber-200 focus:ring-amber-400"}`} />
                    </div>
                  ))}
                </div>
              )}
              {Object.values(remarksInput).some(r => r?.trim()) && (
                <div className="px-4 py-3 border-t border-amber-100 flex justify-end gap-2">
                  <button onClick={() => setRemarksInput({})} className="px-3 py-1.5 text-sm text-gray-600 border border-gray-300 rounded hover:bg-gray-50 transition-colors">Изчисти</button>
                  <button onClick={saveRemarks} disabled={createRemarkMutation.isPending}
                    className="flex items-center gap-1.5 px-4 py-1.5 bg-[#1a3a6a] text-white text-sm rounded hover:bg-[#162f57] transition-colors disabled:opacity-60">
                    <Check className="w-3.5 h-3.5" /> Запази ({Object.values(remarksInput).filter(r => r?.trim()).length})
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ── Existing remarks list ── */}
          {sorted.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">Няма ученици.</div>
          ) : (() => {
            const studentsWithRemarks = sorted.filter(s => sr(s.id).length > 0);
            return studentsWithRemarks.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-sm">Няма въведени отзиви. Натиснете „Въведи отзив“, за да добавите.</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {studentsWithRemarks.map((s) => {
                  const past = sr(s.id);
                  return (
                    <div key={s.id} className="px-4 py-3">
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="text-gray-400 text-xs">{s.number}.</span>
                        <span className="font-medium text-sm text-gray-800">{s.firstName} {s.lastName}</span>
                        {s.isSen && <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold bg-purple-100 text-purple-700 px-1 py-0.5 rounded-sm"><HeartPulse className="w-2.5 h-2.5" />СОП</span>}
                        <span className="text-[10px] text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-sm">{past.length} отз.</span>
                      </div>
                      <div className="space-y-1">
                        {past.map((r) => (
                          <div key={r.id} className={`text-xs rounded border px-3 py-2 flex items-center justify-between gap-2 ${r.kind === "praise" ? "bg-green-50 border-green-100 text-green-800" : "bg-amber-50 border-amber-100 text-gray-600"}`}>
                            <span><strong>{r.kind === "praise" ? "Похвала: " : "Забележка: "}</strong>„{r.content}"</span>
                            <button onClick={() => doDelete(() => delRemark(r.id), ["/api/remarks"], "Отзивът е изтрит.")}
                              className="shrink-0 text-red-400 hover:text-red-600 transition-colors" title="Изтрий"><Trash2 className="w-3 h-3" /></button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* ═══════════════ THEMES TAB ═══════════════ */}
      {activeTab === "themes" && (
        <div className="bg-white rounded-b-lg border border-t-0 border-gray-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
            <span className="text-sm font-medium text-gray-700">Теми по {activeSubjectName}</span>
          </div>
          <div className="p-4 space-y-4">
            {/* Predefined themes */}
            <div className="p-3 bg-blue-50 border border-blue-200 rounded space-y-2">
              <p className="text-xs font-semibold text-[#1a3a6a]">Избери тема от учебната програма (МОН):</p>
              <div className="flex gap-2 flex-wrap">
                <div className="flex rounded overflow-hidden border border-blue-200 text-xs">
                  <button onClick={() => setPredefinedGrade("5")}
                    className={`px-3 py-1.5 font-medium transition-colors ${predefinedGrade==="5" ? "bg-[#1a3a6a] text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}>5 клас</button>
                  <button onClick={() => setPredefinedGrade("6")}
                    className={`px-3 py-1.5 font-medium transition-colors ${predefinedGrade==="6" ? "bg-[#1a3a6a] text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}>6 клас</button>
                </div>
                <select value={selectedPredefined} onChange={(e) => setSelectedPredefined(e.target.value)}
                  className="flex-1 min-w-48 text-sm border border-blue-200 rounded px-2 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-[#1a3a6a]">
                  <option value="">— Изберете тема —</option>
                  {predefinedList.map((t) => (
                    <option key={t} value={t} disabled={t.startsWith("—")}>{t}</option>
                  ))}
                </select>
                <button onClick={() => saveTheme(selectedPredefined)} disabled={!selectedPredefined || selectedPredefined.startsWith("—") || createThemeMutation.isPending}
                  className="px-3 py-1.5 bg-[#1a3a6a] text-white text-sm rounded hover:bg-[#162f57] transition-colors disabled:opacity-50">
                  + Добави
                </button>
              </div>
            </div>

            {/* Custom theme */}
            <div className="flex gap-2">
              <input value={newTheme} onChange={(e) => setNewTheme(e.target.value)} onKeyDown={(e) => e.key==="Enter" && saveTheme(newTheme)}
                placeholder="Или въведете собствена тема..." className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-[#1a3a6a]" />
              <button onClick={() => saveTheme(newTheme)} disabled={!newTheme.trim() || createThemeMutation.isPending}
                className="flex items-center gap-1 px-3 py-1.5 bg-[#1a3a6a] text-white text-sm rounded hover:bg-[#162f57] transition-colors disabled:opacity-50">
                <Plus className="w-3.5 h-3.5" /> Добави
              </button>
            </div>

            {/* Themes list */}
            {themes?.length === 0 ? <p className="text-center text-gray-400 text-sm py-4">Няма добавени теми.</p> : (
              <div className="space-y-1">
                {themes?.map((t, i) => (
                  <div key={t.id} className="flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-100 rounded text-sm text-gray-700 group">
                    <span className="text-gray-400 text-xs w-5 shrink-0">{i+1}.</span>
                    <span className="flex-1">{t.title}</span>
                    <span className="shrink-0 rounded bg-white/60 px-1.5 py-0.5 text-[10px] text-gray-400">{fmtDate(t.date)}</span>
                    <button onClick={() => doDelete(() => delTheme(t.id), ["/api/themes"], "Темата е изтрита.")}
                      className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 transition-all" title="Изтрий">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════ ПРЕГЛЕД TAB ═══════════════ */}
      {activeTab === "view" && (
        <div className="space-y-3">
          {/* Sub-tabs */}
          <div className="flex gap-1 bg-white rounded-lg border border-gray-200 p-1">
            {(["grades", "absences"] as const).map((sub) => (
              <button key={sub} onClick={() => { setViewSubTab(sub); setSelectedGradeDetail(null); }}
                className={`flex-1 py-1.5 text-sm font-medium rounded transition-colors ${viewSubTab === sub ? "bg-[#1a3a6a] text-white" : "text-gray-500 hover:bg-gray-100"}`}>
                {sub === "grades" ? "Оценки" : "Отсъствия"}
              </button>
            ))}
          </div>

          {sorted.length === 0 ? <div className="bg-white rounded-lg border border-gray-200 p-8 text-center text-gray-400 text-sm">Няма ученици в класа.</div> : (
            sorted.map((s) => {
              const sGrades   = sg(s.id);
              const sAbsences = sa(s.id);

              if (viewSubTab === "grades") {
                return (
                  <div key={s.id} className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                    <div className="px-3 py-2 bg-[#1a3a6a]/5 border-b border-gray-100 flex items-center gap-2">
                      <span className="text-gray-500 text-xs">{s.number}.</span>
                      <span className="font-semibold text-[#1a3a6a] text-sm">{s.firstName} {s.lastName}</span>
                      {s.isSen && <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold bg-purple-100 text-purple-700 px-1 py-0.5 rounded-sm"><HeartPulse className="w-2.5 h-2.5" />СОП</span>}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#1a3a6a]/80 text-white">
                            <th className="px-2 py-1 text-center font-medium border-r border-white/20" colSpan={2}>1 СРОК</th>
                            <th className="px-2 py-1 text-center font-medium border-r border-white/20" colSpan={2}>2 СРОК</th>
                            <th className="px-2 py-1 text-center font-medium">ГОД.</th>
                          </tr>
                          <tr className="bg-[#1a3a6a]/60 text-white/80 text-[10px]">
                            <th className="px-2 py-1 text-center font-medium">Текущи</th>
                            <th className="px-2 py-1 text-center border-l border-white/10 font-medium">Срочна</th>
                            <th className="px-2 py-1 text-center border-l border-white/20 font-medium">Текущи</th>
                            <th className="px-2 py-1 text-center border-l border-white/10 font-medium">Срочна</th>
                            <th className="px-2 py-1 border-l border-white/20"></th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="align-top">
                            {[
                              sGrades.filter(g => g.type === "Текуща оценка" && getSrokT(g) === 1),
                              sGrades.filter(g => g.type === "Срочна оценка" && getSrokT(g) === 1),
                              sGrades.filter(g => g.type === "Текуща оценка" && getSrokT(g) === 2),
                              sGrades.filter(g => g.type === "Срочна оценка" && getSrokT(g) === 2),
                              sGrades.filter(g => g.type === "Годишна оценка"),
                            ].map((cell, ci) => (
                              <td key={ci} className={`px-2 py-2 ${ci > 0 ? "border-l border-gray-100" : ""}`}>
                                {cell.length === 0 ? <span className="text-gray-300">—</span> : (
                                  <div className="flex flex-wrap gap-1">
                                    {cell.map(g => (
                                      <div key={g.id} className="group relative">
                                        <button
                                          onClick={() => setSelectedGradeDetail(selectedGradeDetail?.id === g.id ? null : { id: g.id, value: g.value, type: g.type, comment: g.comment ?? null })}
                                          style={{ background: GC[g.value as keyof typeof GC]?.bg, color: GC[g.value as keyof typeof GC]?.text }}
                                          className={`w-7 h-7 rounded font-bold text-sm flex items-center justify-center transition-all hover:opacity-80 ${selectedGradeDetail?.id === g.id ? "ring-2 ring-offset-1 ring-[#1a3a6a]" : ""}`}>
                                          {g.value}
                                        </button>
                                        <button onClick={() => doDelete(() => delGrade(g.id), ["/api/grades"], "Оценката е изтрита.")}
                                          className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] leading-none flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                          ×
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    {/* Detail panel */}
                    {selectedGradeDetail && sGrades.find(g => g.id === selectedGradeDetail.id) && (() => {
                      const g = sGrades.find(x => x.id === selectedGradeDetail.id)!;
                      return (
                        <div className="mx-3 my-2 bg-[#1a3a6a]/5 border border-[#1a3a6a]/20 rounded px-3 py-2 flex items-start gap-3">
                          <span style={{ background: GC[g.value as keyof typeof GC]?.bg, color: GC[g.value as keyof typeof GC]?.text }}
                            className="w-8 h-8 rounded font-bold text-base flex items-center justify-center shrink-0">{g.value}</span>
                          <div className="flex-1 text-xs space-y-0.5">
                            <div><span className="text-gray-400">Тип: </span><span className="font-medium">{g.type}</span>{g.evaluationType && g.evaluationType !== "Текуща" && <span className="ml-2 text-[#1a3a6a] font-semibold">{g.evaluationType}</span>}</div>
                            <div><span className="text-gray-400">Дата: </span><span className="font-medium">{fmtDate(g.date)}</span></div>
                            {g.comment && <div><span className="text-gray-400">Коментар: </span><span>{g.comment}</span></div>}
                          </div>
                          <button onClick={() => setSelectedGradeDetail(null)} className="text-gray-400 hover:text-gray-600 text-lg leading-none shrink-0">×</button>
                        </div>
                      );
                    })()}
                  </div>
                );
              }

              // Absences view
              return (
                <div key={s.id} className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                  <div className="px-3 py-2 bg-[#1a3a6a]/5 border-b border-gray-100 flex items-center gap-2">
                    <span className="text-gray-500 text-xs">{s.number}.</span>
                    <span className="font-semibold text-[#1a3a6a] text-sm">{s.firstName} {s.lastName}</span>
                    {s.supportOriginalClassName && <span className="rounded bg-purple-50 px-1 py-0.5 text-[9px] text-purple-700">от {s.supportOriginalClassName}</span>}
                    {s.isSen && <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold bg-purple-100 text-purple-700 px-1 py-0.5 rounded-sm"><HeartPulse className="w-2.5 h-2.5" />СОП</span>}
                    {sAbsences.length > 0 && <span className="ml-auto text-[10px] text-red-600 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">{sAbsences.length} отс.</span>}
                  </div>
                  {sAbsences.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-gray-300">Няма отсъствия</div>
                  ) : (
                    <div className="p-2 space-y-1">
                      {sAbsences.sort((a,b)=>new Date(b.date||0).getTime()-new Date(a.date||0).getTime()).map((a) => (
                        <div key={a.id} className={`group flex items-center gap-2 px-2 py-1.5 rounded border text-xs ${a.isExcused ? "bg-green-50 border-green-200 text-green-800" : a.value === "1/3" ? "bg-orange-50 border-orange-200 text-orange-800" : "bg-red-50 border-red-200 text-red-800"}`}>
                          <span className="font-bold shrink-0">{a.value}</span>
                          <span className="flex-1 font-medium">{a.value === "1/3" ? "Закъснение" : a.isExcused ? "Уважително" : "Неуважително"}</span>
                          <span className="text-[10px] opacity-60 shrink-0 bg-white/60 rounded px-1.5 py-0.5">{fmtDate(a.date)}</span>
                          <button onClick={() => doDelete(() => delAbsence(a.id), ["/api/absences"], "Отсъствието е изтрито.")}
                            className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 transition-all shrink-0" title="Изтрий">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}

        </div>
      )}

      {/* Grade detail dialog */}
      <Dialog isOpen={selectedGradeDetail !== null} onClose={() => setSelectedGradeDetail(null)} title="Детайли на оценката">
        {selectedGradeDetail && (
          <div className="space-y-3">
            <div className="p-4 rounded-lg flex items-center gap-3" style={{ background: GC[selectedGradeDetail.value as keyof typeof GC]?.bg + "20" }}>
              <span className="text-3xl font-bold" style={{ color: GC[selectedGradeDetail.value as keyof typeof GC]?.bg }}>{selectedGradeDetail.value}</span>
              <p className="text-sm font-medium text-gray-700">{selectedGradeDetail.type}</p>
            </div>
            {selectedGradeDetail.comment ? <div className="bg-gray-50 border border-gray-200 rounded p-3"><p className="text-xs font-semibold text-gray-500 mb-1">КОМЕНТАР</p><p className="text-sm text-gray-800">{selectedGradeDetail.comment}</p></div> : <p className="text-center text-gray-400 text-sm">Няма коментар</p>}
          </div>
        )}
      </Dialog>

      {/* Add student dialog */}
      <Dialog isOpen={isAddStudentOpen} onClose={() => setIsAddStudentOpen(false)} title="Добавяне на ученик">
        <form onSubmit={handleAddStudent} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><label className="text-xs font-medium text-gray-700">Име</label><Input required value={studentForm.firstName} onChange={(e) => setStudentForm({...studentForm, firstName: e.target.value})} placeholder="Иван" /></div>
            <div className="space-y-1"><label className="text-xs font-medium text-gray-700">Фамилия</label><Input required value={studentForm.lastName} onChange={(e) => setStudentForm({...studentForm, lastName: e.target.value})} placeholder="Иванов" /></div>
          </div>
          <div className="space-y-1"><label className="text-xs font-medium text-gray-700">Номер в клас</label><Input required type="number" min="1" value={studentForm.number} onChange={(e) => setStudentForm({...studentForm, number: e.target.value})} placeholder="12" /></div>
          <label className="flex items-center gap-3 p-3 border border-gray-200 rounded cursor-pointer hover:bg-gray-50 transition-colors">
            <input type="checkbox" className="w-4 h-4 accent-[#1a3a6a]" checked={studentForm.isSen} onChange={(e) => setStudentForm({...studentForm, isSen: e.target.checked})} />
            <div><p className="font-semibold text-sm text-gray-800">СОП</p><p className="text-xs text-gray-500">Специални образователни потребности</p></div>
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
            <Button variant="ghost" type="button" onClick={() => setIsAddStudentOpen(false)}>Отказ</Button>
            <Button type="submit" isLoading={createStudentMutation.isPending}>Добави</Button>
          </div>
        </form>
      </Dialog>

      <Dialog isOpen={isEditNamesOpen} onClose={() => setIsEditNamesOpen(false)} title="Редактиране на имена">
        <form onSubmit={handleEditStudentNames} className="space-y-4">
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">Ученик</label>
            <select
              value={editStudentId ?? ""}
              onChange={(event) => {
                const id = Number(event.target.value);
                const student = sorted.find((item) => item.id === id);
                setEditStudentId(student?.id ?? null);
                setEditStudentForm({ firstName: student?.firstName ?? "", lastName: student?.lastName ?? "" });
              }}
              className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm"
              required
            >
              <option value="">Избери ученик...</option>
              {sorted.map((student) => (
                <option key={student.id} value={student.id}>{student.firstName} {student.lastName}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Име</label>
              <Input required value={editStudentForm.firstName} onChange={(event) => setEditStudentForm((current) => ({ ...current, firstName: event.target.value }))} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Фамилия</label>
              <Input required value={editStudentForm.lastName} onChange={(event) => setEditStudentForm((current) => ({ ...current, lastName: event.target.value }))} />
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
            <Button variant="ghost" type="button" onClick={() => setIsEditNamesOpen(false)}>Отказ</Button>
            <Button type="submit" isLoading={updateStudentMutation.isPending}>Запази името</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
