import { useState } from "react";
import { format } from "date-fns";
import { bg } from "date-fns/locale";
import { BookOpen, LogOut, GraduationCap, Clock, MessageSquare } from "lucide-react";
import { useGrades } from "@/hooks/use-grades";
import { useAbsences } from "@/hooks/use-absences";
import { useRemarks } from "@/hooks/use-remarks";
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

const VID_PRESETS = ["Контролно","Входно ниво","Изходно ниво","Класна работа 1","Класна работа 2","Писмено изпитване","Смарт тест"];

export default function MyGradesPage({ session, onLogout }: Props) {
  const [tab, setTab] = useState<Tab>("grades");
  const [expandedGradeId, setExpandedGradeId] = useState<number | null>(null);

  const { data: grades = [], isLoading: gLoad } = useGrades(session.studentId);
  const { data: absences = [], isLoading: aLoad } = useAbsences(session.studentId);
  const { data: remarks = [], isLoading: rLoad } = useRemarks(session.studentId);

  const sortedGrades = [...grades].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  const sortedAbsences = [...absences].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  const sortedRemarks = [...remarks].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const totalAbsences = absences.filter((a) => a.value !== "1/3").length;
  const unexcused = absences.filter((a) => a.value !== "1/3" && !a.isExcused).length;
  const excused = absences.filter((a) => a.value !== "1/3" && a.isExcused).length;
  const late = absences.filter((a) => a.value === "1/3").length;

  const tabs: { key: Tab; label: string; icon: React.ReactNode; count?: number }[] = [
    { key: "grades", label: "Оценки", icon: <GraduationCap className="w-4 h-4" />, count: grades.length },
    { key: "absences", label: "Отсъствия", icon: <Clock className="w-4 h-4" />, count: totalAbsences },
    { key: "remarks", label: "Забележки", icon: <MessageSquare className="w-4 h-4" />, count: remarks.length },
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
              <div className="text-sm text-gray-500 mt-0.5">{session.className} · Математика</div>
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
              ) : sortedGrades.length === 0 ? (
                <div className="p-10 text-center text-gray-400 text-sm">Няма записани оценки.</div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {sortedGrades.map((g) => {
                    const isExpanded = expandedGradeId === g.id;
                    const isSrok = g.evaluationType === "1 срок" || g.evaluationType === "2 срок";
                    const showBadge = g.evaluationType && g.evaluationType !== "Текуща";
                    const badgeColor = isSrok
                      ? "bg-purple-100 text-purple-700"
                      : "bg-[#1a3a6a]/10 text-[#1a3a6a]";
                    return (
                      <div key={g.id}>
                        <button
                          onClick={() => setExpandedGradeId(isExpanded ? null : g.id)}
                          className="w-full flex items-center gap-3 px-5 py-3.5 text-left hover:bg-gray-50 transition-colors"
                        >
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg shrink-0 ${GRADE_COLORS[g.value] ?? "bg-gray-200 text-gray-700"}`}>
                            {g.value}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-medium text-gray-800">{g.type}</span>
                              {showBadge && (
                                <span className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full ${badgeColor}`}>
                                  {g.evaluationType}
                                </span>
                              )}
                            </div>
                            {g.comment && <div className="text-xs text-gray-500 mt-0.5 leading-snug">{g.comment}</div>}
                          </div>
                          <div className="text-xs text-gray-400 shrink-0 text-right">
                            <div>{fmtDate(g.date)}</div>
                            <div className="text-[10px] text-gray-300 mt-0.5">{isExpanded ? "▲" : "▼"}</div>
                          </div>
                        </button>
                        {isExpanded && (
                          <div className="px-5 pb-4 pt-1 bg-[#1a3a6a]/5 border-t border-gray-100">
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                              <div><span className="text-gray-400">Тип:</span> <span className="font-medium text-gray-700">{g.type}</span></div>
                              <div><span className="text-gray-400">Дата:</span> <span className="font-medium text-gray-700">{fmtDate(g.date)}</span></div>
                              {showBadge && <div className="col-span-2"><span className="text-gray-400">{isSrok ? "Срок:" : "Вид:"}</span> <span className={`font-semibold ${isSrok ? "text-purple-700" : "text-[#1a3a6a]"}`}>{g.evaluationType}</span></div>}
                              {g.comment && <div className="col-span-2"><span className="text-gray-400">Коментар:</span> <span className="text-gray-700">{g.comment}</span></div>}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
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
                        <span className="flex-1 text-sm text-gray-700">{absenceLabel(a.value, a.isExcused)}</span>
                        <span className="text-xs text-gray-400">{fmtDate(a.date)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── ЗАБЕЛЕЖКИ ── */}
          {tab === "remarks" && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              {rLoad ? (
                <div className="p-8 text-center text-sm text-gray-400">Зареждане...</div>
              ) : sortedRemarks.length === 0 ? (
                <div className="p-10 text-center text-gray-400 text-sm">Няма записани забележки.</div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {sortedRemarks.map((r) => (
                    <div key={r.id} className="px-5 py-3.5">
                      <div className="flex justify-between items-start gap-4">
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
