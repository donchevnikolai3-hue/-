import { useState } from "react";
import { format } from "date-fns";
import { bg } from "date-fns/locale";
import { BookOpen, LogOut, GraduationCap, Clock, MessageSquare } from "lucide-react";
import { useGrades } from "@/hooks/use-grades";
import { useAbsences } from "@/hooks/use-absences";
import { useRemarks } from "@/hooks/use-remarks";
import { useSubjects } from "@/hooks/use-subjects";
import type { Session } from "./login";

type Tab = "grades" | "absences" | "remarks";

function absenceLabel(value: string, isExcused: boolean) {
  if (value === "1/3") return "Закъснение";
  if (value === "1/2") return "Половин отсъствие";
  if (isExcused) return "Уважително";
  return "Неуважително";
}

const GRADE_COLORS: Record<number, string> = {
  2: "bg-red-500 text-white",
  3: "bg-orange-400 text-white",
  4: "bg-yellow-400 text-gray-900",
  5: "bg-cyan-500 text-white",
  6: "bg-emerald-500 text-white",
};

function fmtDate(d: string | Date | null | undefined) {
  if (d == null) return "—";
  try {
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return "—";
    return format(dt, "d MMM yyyy", { locale: bg });
  } catch { return "—"; }
}

interface Props {
  session: Extract<Session, { role: "student" }>;
  onLogout: () => void;
}

function getSrok(date: string | Date | null | undefined): 1 | 2 {
  if (!date) return 1;
  const m = new Date(date).getMonth() + 1;
  return m >= 2 && m <= 8 ? 2 : 1;
}

const GC_INLINE: Record<number, string> = {
  2: "bg-red-500 text-white",
  3: "bg-orange-400 text-white",
  4: "bg-yellow-400 text-gray-900",
  5: "bg-cyan-500 text-white",
  6: "bg-emerald-500 text-white",
};

type GradeItem = { id: number; value: number; type: string; evaluationType?: string | null; comment?: string | null; date: string | Date | null };

function GradeChips({ grades, selectedId, onSelect }: { grades: GradeItem[]; selectedId: number | null; onSelect: (id: number | null) => void }) {
  if (grades.length === 0) return <span className="text-gray-300 text-xs">—</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {grades.map(g => (
        <button key={g.id} onClick={() => onSelect(selectedId === g.id ? null : g.id)}
          className={`w-7 h-7 rounded font-bold text-sm flex items-center justify-center transition-all ${GC_INLINE[g.value] ?? "bg-gray-200 text-gray-700"} ${selectedId === g.id ? "ring-2 ring-offset-1 ring-[#1a3a6a]" : "hover:opacity-80"}`}>
          {g.value}
        </button>
      ))}
    </div>
  );
}

export default function MyGradesPage({ session, onLogout }: Props) {
  const [tab, setTab] = useState<Tab>("grades");
  const [selectedGradeId, setSelectedGradeId] = useState<number | null>(null);

  const { data: grades = [], isLoading: gLoad } = useGrades(session.studentId);
  const { data: absences = [], isLoading: aLoad } = useAbsences(session.studentId);
  const { data: remarks = [], isLoading: rLoad } = useRemarks(session.studentId);
  const { data: subjects = [] } = useSubjects();

  const sortedGrades = [...grades].sort(
    (a, b) => new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime()
  );
  const sortedAbsences = [...absences].sort(
    (a, b) => new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime()
  );
  const sortedRemarks = [...remarks].sort(
    (a, b) => new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime()
  );

  const totalAbsences = absences.filter((a) => a.value !== "1/3").length;
  const unexcused = absences.filter((a) => a.value !== "1/3" && !a.isExcused).length;
  const excused = absences.filter((a) => a.value !== "1/3" && a.isExcused).length;
  const late = absences.filter((a) => a.value === "1/3").length;
  const gradeSubjects = subjects.filter((subject) => grades.some((grade) => grade.subjectId === subject.id));

  const tabs: { key: Tab; label: string; icon: React.ReactNode; count?: number }[] = [
    { key: "grades", label: "Оценки", icon: <GraduationCap className="w-4 h-4" />, count: grades.length },
    { key: "absences", label: "Отсъствия", icon: <Clock className="w-4 h-4" />, count: totalAbsences },
    { key: "remarks", label: "Отзиви", icon: <MessageSquare className="w-4 h-4" />, count: remarks.length },
  ];

  return (
    <div className="min-h-screen bg-[#f0f2f5] flex flex-col">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-14 bg-[#1a3a6a] flex items-center justify-between px-4 z-50 shadow-md">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-white/15 rounded flex items-center justify-center">
            <BookOpen className="w-4 h-4 text-white" />
          </div>
          <span className="text-white font-bold text-lg tracking-wide">НЕИСПУО</span>
          <span className="text-white/55 text-sm ml-1 hidden sm:inline">{new Date().getFullYear()}</span>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 text-white/80 text-sm font-medium">
          <span>🏛</span>
          <span>СУ „Константин Петканов"</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <div className="text-white text-sm font-medium leading-tight">{session.name}</div>
            <div className="text-white/55 text-xs">{session.className}</div>
          </div>
          <button
            onClick={onLogout}
            title="Изход"
            data-testid="button-student-logout"
            className="flex items-center gap-1.5 text-white/70 hover:text-white text-xs px-2.5 py-1.5 rounded-lg hover:bg-white/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Изход</span>
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 pt-14 flex flex-col items-center">
        <div className="w-full max-w-lg px-4 py-6">

          {/* Student card */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-5 py-4 mb-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-[#1a3a6a]/10 flex items-center justify-center text-[#1a3a6a] font-bold text-lg select-none">
              {session.name.charAt(0)}
            </div>
            <div>
              <div className="font-bold text-gray-900 text-lg leading-tight">{session.name}</div>
              <div className="text-sm text-gray-500 mt-0.5">{session.className} · Ученически дневник</div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mb-4">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                data-testid={`tab-student-${t.key}`}
                className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-sm font-medium transition-colors border-b-2 ${
                  tab === t.key
                    ? "border-[#1a3a6a] text-[#1a3a6a] bg-[#1a3a6a]/5"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                }`}
              >
                {t.icon}
                <span className="hidden sm:inline">{t.label}</span>
                {t.count !== undefined && t.count > 0 && (
                  <span className={`text-xs rounded-full px-1.5 py-0.5 min-w-[20px] text-center ${
                    tab === t.key ? "bg-[#1a3a6a] text-white" : "bg-gray-100 text-gray-600"
                  }`}>{t.count}</span>
                )}
              </button>
            ))}
          </div>

          {/* ── ОЦЕНКИ ── */}
          {tab === "grades" && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              {gLoad ? (
                <div className="p-8 text-center text-sm text-gray-400">Зареждане...</div>
              ) : (
                <>
                  {/* Grade grid */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse min-w-[520px]">
                      <thead>
                        <tr className="bg-[#1a3a6a] text-white text-xs">
                          <th className="px-3 py-2 text-left font-semibold w-28">Предмет</th>
                          <th className="px-3 py-2 text-center font-semibold border-l border-white/20" colSpan={2}>ПЪРВИ СРОК</th>
                          <th className="px-3 py-2 text-center font-semibold border-l border-white/20" colSpan={2}>ВТОРИ СРОК</th>
                          <th className="px-3 py-2 text-center font-semibold border-l border-white/20">ГОДИШНА</th>
                        </tr>
                        <tr className="bg-[#1a3a6a]/80 text-white/90 text-[10px]">
                          <th className="px-3 py-1.5"></th>
                          <th className="px-3 py-1.5 text-center border-l border-white/20 font-medium">Текущи</th>
                          <th className="px-3 py-1.5 text-center border-l border-white/10 font-medium">Срочна</th>
                          <th className="px-3 py-1.5 text-center border-l border-white/20 font-medium">Текущи</th>
                          <th className="px-3 py-1.5 text-center border-l border-white/10 font-medium">Срочна</th>
                          <th className="px-3 py-1.5 border-l border-white/20"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {gradeSubjects.map((subject) => (
                          <tr key={subject.id} className="border-b border-gray-100 align-top">
                            <td className="px-3 py-3 font-semibold text-[#1a3a6a] text-xs leading-tight">{subject.name}</td>
                            <td className="px-3 py-3 border-l border-gray-100">
                              <GradeChips grades={grades.filter(g => g.subjectId === subject.id && g.type === "Текуща оценка" && getSrok(g.date) === 1)}
                                selectedId={selectedGradeId} onSelect={setSelectedGradeId} />
                            </td>
                            <td className="px-3 py-3 border-l border-gray-100 text-center">
                              <GradeChips grades={grades.filter(g => g.subjectId === subject.id && g.type === "Срочна оценка" && g.evaluationType === "1 срок")}
                                selectedId={selectedGradeId} onSelect={setSelectedGradeId} />
                            </td>
                            <td className="px-3 py-3 border-l border-gray-100">
                              <GradeChips grades={grades.filter(g => g.subjectId === subject.id && g.type === "Текуща оценка" && getSrok(g.date) === 2)}
                                selectedId={selectedGradeId} onSelect={setSelectedGradeId} />
                            </td>
                            <td className="px-3 py-3 border-l border-gray-100 text-center">
                              <GradeChips grades={grades.filter(g => g.subjectId === subject.id && g.type === "Срочна оценка" && g.evaluationType === "2 срок")}
                                selectedId={selectedGradeId} onSelect={setSelectedGradeId} />
                            </td>
                            <td className="px-3 py-3 border-l border-gray-100 text-center">
                              <GradeChips grades={grades.filter(g => g.subjectId === subject.id && g.type === "Годишна оценка")}
                                selectedId={selectedGradeId} onSelect={setSelectedGradeId} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {/* Detail panel for selected grade */}
                  {selectedGradeId && (() => {
                    const g = grades.find(x => x.id === selectedGradeId);
                    if (!g) return null;
                    const showVid = g.evaluationType && g.evaluationType !== "Текуща";
                    return (
                      <div className="mx-4 my-3 bg-[#1a3a6a]/5 border border-[#1a3a6a]/20 rounded-lg px-4 py-3">
                        <div className="flex items-center gap-3 mb-2">
                          <span className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg shrink-0 ${GRADE_COLORS[g.value] ?? "bg-gray-200 text-gray-700"}`}>{g.value}</span>
                          <div>
                            <div className="font-semibold text-[#1a3a6a] text-sm">{g.type}</div>
                            {showVid && <span className="text-[11px] font-medium text-[#1a3a6a]/70">{g.evaluationType}</span>}
                          </div>
                          <button onClick={() => setSelectedGradeId(null)} className="ml-auto text-gray-400 hover:text-gray-600 text-lg leading-none">×</button>
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                          <div><span className="text-gray-400">Дата: </span><span className="font-medium text-gray-700">{fmtDate(g.date)}</span></div>
                          {g.comment && <div className="col-span-2"><span className="text-gray-400">Коментар: </span><span className="text-gray-700">{g.comment}</span></div>}
                        </div>
                      </div>
                    );
                  })()}
                  {grades.length === 0 && !gLoad && (
                    <div className="p-10 text-center text-gray-400 text-sm">Няма записани оценки.</div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ── ОТСЪСТВИЯ ── */}
          {tab === "absences" && (
            <div className="space-y-3">
              {/* Summary */}
              {absences.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-5 py-4">
                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Обобщение</div>
                  <div className="grid grid-cols-2 gap-3">
                    {unexcused > 0 && (
                      <div className="flex items-center justify-between bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                        <span className="text-xs text-red-700">Неуважително</span>
                        <span className="font-bold text-red-800 text-sm">{unexcused}</span>
                      </div>
                    )}
                    {excused > 0 && (
                      <div className="flex items-center justify-between bg-green-50 border border-green-100 rounded-lg px-3 py-2">
                        <span className="text-xs text-green-700">Уважително</span>
                        <span className="font-bold text-green-800 text-sm">{excused}</span>
                      </div>
                    )}
                    {late > 0 && (
                      <div className="flex items-center justify-between bg-yellow-50 border border-yellow-100 rounded-lg px-3 py-2">
                        <span className="text-xs text-yellow-700">Закъснения</span>
                        <span className="font-bold text-yellow-800 text-sm">{late}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2 col-span-2">
                      <span className="text-xs text-gray-600">Общо отсъствия</span>
                      <span className="font-bold text-gray-800 text-sm">{totalAbsences}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* List */}
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                {aLoad ? (
                  <div className="p-8 text-center text-sm text-gray-400">Зареждане...</div>
                ) : sortedAbsences.length === 0 ? (
                  <div className="p-10 text-center text-gray-400 text-sm">Няма записани отсъствия.</div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {sortedAbsences.map((a) => (
                      <div key={a.id} className="flex items-center gap-3 px-5 py-3">
                        <div className={`w-2 h-2 rounded-full shrink-0 ${
                          a.value === "1/3" ? "bg-yellow-400" :
                          a.isExcused ? "bg-green-500" :
                          "bg-red-500"
                        }`} />
                        <span className="flex-1 text-sm text-gray-700">{absenceLabel(a.value, a.isExcused ?? false)}</span>
                        <span className="text-xs text-gray-400">{fmtDate(a.date)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── ОТЗИВИ ── */}
          {tab === "remarks" && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              {rLoad ? (
                <div className="p-8 text-center text-sm text-gray-400">Зареждане...</div>
              ) : sortedRemarks.length === 0 ? (
                <div className="p-10 text-center text-gray-400 text-sm">Няма записани отзиви.</div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {sortedRemarks.map((r) => (
                    <div key={r.id} className={`px-5 py-3.5 ${r.kind === "praise" ? "bg-green-50/50" : ""}`}>
                      <div className="flex justify-between items-start gap-4">
                        <span className={`shrink-0 rounded px-2 py-1 text-xs font-semibold ${r.kind === "praise" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
                          {r.kind === "praise" ? "Похвала" : "Забележка"}
                        </span>
                        <p className="text-sm text-gray-800 flex-1">{r.content}</p>
                        <span className="text-xs text-gray-400 shrink-0">{fmtDate(r.date)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
