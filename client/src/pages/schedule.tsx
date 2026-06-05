import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useClasses } from "@/hooks/use-classes";
import { Trash2, Clock, Plus, Minus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Schedule, Class } from "@shared/schema";

const ALL_DAYS = [
  { num: 1, full: "Понеделник", short: "Пон" },
  { num: 2, full: "Вторник",    short: "Вт"  },
  { num: 3, full: "Сряда",      short: "Ср"  },
  { num: 4, full: "Четвъртък",  short: "Чет" },
  { num: 5, full: "Петък",      short: "Пет" },
  { num: 6, full: "Събота",     short: "Съб" },
  { num: 7, full: "Неделя",     short: "Нед" },
];

function nextTime(from: string, durationMin = 40): string {
  const [h, m] = from.split(":").map(Number);
  const total = h * 60 + m + durationMin;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function addMinutes(time: string, mins: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + mins;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

const INITIAL_PERIODS: { num: number; from: string; to: string }[] = [
  { num: 1, from: "07:30", to: "08:10" },
  { num: 2, from: "08:20", to: "09:00" },
  { num: 3, from: "09:10", to: "09:50" },
  { num: 4, from: "10:10", to: "10:50" },
  { num: 5, from: "11:00", to: "11:40" },
  { num: 6, from: "11:50", to: "12:30" },
  { num: 7, from: "12:40", to: "13:20" },
];

export default function SchedulePage() {
  const { toast } = useToast();
  const { data: classes } = useClasses();
  const { data: scheduleEntries = [] } = useQuery<Schedule[]>({
    queryKey: ["/api/schedule"],
  });

  const [periods, setPeriods] = useState(INITIAL_PERIODS);
  const [editingPeriod, setEditingPeriod] = useState<number | null>(null);
  const [activeCell, setActiveCell] = useState<{ day: number; period: number } | null>(null);
  const [showWeekend, setShowWeekend] = useState(false);

  const visibleDays = showWeekend ? ALL_DAYS : ALL_DAYS.slice(0, 5);

  const upsertMutation = useMutation({
    mutationFn: async (data: { classId: number; dayOfWeek: number; periodNumber: number; timeFrom: string; timeTo: string }) => {
      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Грешка");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/schedule"] });
      setActiveCell(null);
    },
    onError: () => toast({ title: "Грешка", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/schedule/${id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Грешка");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/schedule"] }),
    onError: () => toast({ title: "Грешка при изтриване", variant: "destructive" }),
  });

  const getEntry = (day: number, period: number) =>
    scheduleEntries.find(e => e.dayOfWeek === day && e.periodNumber === period);

  const getClassName = (classId: number) =>
    classes?.find(c => c.id === classId)?.name ?? "?";

  const handleCellClick = (day: number, period: number) => {
    setActiveCell(prev =>
      prev?.day === day && prev?.period === period ? null : { day, period }
    );
  };

  const handleSelectClass = (classId: number | null) => {
    if (!activeCell) return;
    const p = periods.find(x => x.num === activeCell.period)!;
    if (classId === null) {
      const entry = getEntry(activeCell.day, activeCell.period);
      if (entry) deleteMutation.mutate(entry.id);
      setActiveCell(null);
    } else {
      upsertMutation.mutate({
        classId,
        dayOfWeek: activeCell.day,
        periodNumber: activeCell.period,
        timeFrom: p.from,
        timeTo: p.to,
      });
    }
  };

  const addPeriod = () => {
    const last = periods[periods.length - 1];
    const newFrom = addMinutes(last.to, 10);
    const newTo = addMinutes(newFrom, 40);
    setPeriods(prev => [...prev, { num: last.num + 1, from: newFrom, to: newTo }]);
  };

  const removePeriod = () => {
    if (periods.length <= 1) return;
    setPeriods(prev => prev.slice(0, -1));
  };

  const updatePeriodTime = (num: number, field: "from" | "to", val: string) => {
    setPeriods(prev => prev.map(p => p.num === num ? { ...p, [field]: val } : p));
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-lg border border-gray-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-[#1a3a6a]">Моето разписание</h1>
          <p className="text-xs text-gray-500 mt-0.5">Натиснете клетка за да зададете клас</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowWeekend(v => !v)}
            className={`px-3 py-1.5 text-xs rounded border font-medium transition-colors ${showWeekend ? "bg-[#1a3a6a] text-white border-[#1a3a6a]" : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"}`}
          >
            {showWeekend ? "✓ Събота/Неделя" : "Добави Събота/Неделя"}
          </button>
          <div className="flex items-center rounded border border-gray-300 overflow-hidden">
            <button onClick={removePeriod} disabled={periods.length <= 1}
              className="px-2 py-1.5 text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors border-r border-gray-300">
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-3 text-xs font-medium text-gray-700">{periods.length} часа</span>
            <button onClick={addPeriod}
              className="px-2 py-1.5 text-gray-600 hover:bg-gray-100 transition-colors border-l border-gray-300">
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Timetable grid */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={{ minWidth: `${180 + visibleDays.length * 100}px` }}>
            <thead>
              <tr className="bg-[#1a3a6a] text-white">
                <th className="px-3 py-2.5 text-left text-xs font-medium w-32">
                  <div className="flex items-center gap-1"><Clock className="w-3 h-3" /> Час</div>
                </th>
                {visibleDays.map(d => (
                  <th key={d.num} className={`px-2 py-2.5 text-center text-xs font-medium ${d.num >= 6 ? "bg-[#162f57]" : ""}`}>
                    <span className="hidden sm:inline">{d.full}</span>
                    <span className="sm:hidden">{d.short}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {periods.map((period) => (
                <tr key={period.num} className="hover:bg-gray-50/30">
                  {/* Period header */}
                  <td className="px-3 py-2 bg-gray-50 border-r border-gray-100 align-top">
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-[#1a3a6a]">{period.num}. час</span>
                      {editingPeriod === period.num ? (
                        <div className="flex flex-col gap-1 mt-1" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-gray-400 w-4">от</span>
                            <input type="time" value={period.from}
                              onChange={e => updatePeriodTime(period.num, "from", e.target.value)}
                              className="text-[10px] border border-gray-200 rounded px-1 py-0.5 flex-1" />
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-gray-400 w-4">до</span>
                            <input type="time" value={period.to}
                              onChange={e => updatePeriodTime(period.num, "to", e.target.value)}
                              className="text-[10px] border border-gray-200 rounded px-1 py-0.5 flex-1" />
                          </div>
                          <button onClick={() => setEditingPeriod(null)}
                            className="text-[10px] text-[#1a3a6a] underline text-left mt-0.5">Готово</button>
                        </div>
                      ) : (
                        <button onClick={() => setEditingPeriod(period.num)}
                          className="text-[10px] text-gray-400 hover:text-[#1a3a6a] text-left transition-colors mt-0.5">
                          {period.from}–{period.to}
                        </button>
                      )}
                    </div>
                  </td>

                  {/* Day cells */}
                  {visibleDays.map((day) => {
                    const entry = getEntry(day.num, period.num);
                    const isActive = activeCell?.day === day.num && activeCell?.period === period.num;
                    const isWeekend = day.num >= 6;
                    return (
                      <td key={day.num} className={`px-2 py-2 text-center relative ${isWeekend ? "bg-gray-50/50" : ""}`}>
                        <button
                          onClick={() => handleCellClick(day.num, period.num)}
                          className={`w-full min-h-[36px] rounded border text-xs font-medium transition-all ${
                            entry
                              ? "bg-[#1a3a6a]/10 border-[#1a3a6a]/30 text-[#1a3a6a] hover:bg-[#1a3a6a]/20"
                              : isActive
                              ? "bg-blue-50 border-blue-400 border-dashed text-gray-400"
                              : "bg-white border-gray-200 border-dashed text-gray-300 hover:border-gray-400 hover:bg-gray-50"
                          }`}
                        >
                          {entry ? (
                            <div className="flex items-center justify-between px-2 gap-1">
                              <span>{getClassName(entry.classId)}</span>
                              <button
                                onClick={e => { e.stopPropagation(); deleteMutation.mutate(entry.id); }}
                                className="text-red-400 hover:text-red-600 transition-colors opacity-60 hover:opacity-100"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          ) : isActive ? (
                            <span className="text-blue-400 text-[10px]">↓ избери</span>
                          ) : (
                            <span>+</span>
                          )}
                        </button>

                        {/* Class picker dropdown */}
                        {isActive && (
                          <div className="absolute left-0 right-0 top-full z-20 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
                            {entry && (
                              <button
                                onClick={() => handleSelectClass(null)}
                                className="w-full px-3 py-2 text-left text-xs text-red-500 hover:bg-red-50 border-b border-gray-100"
                              >
                                ✕ Изтрий
                              </button>
                            )}
                            {classes?.map((cls: Class) => (
                              <button
                                key={cls.id}
                                onClick={() => handleSelectClass(cls.id)}
                                className={`w-full px-3 py-2 text-left text-xs font-medium transition-colors ${
                                  entry?.classId === cls.id
                                    ? "bg-[#1a3a6a]/10 text-[#1a3a6a]"
                                    : "hover:bg-blue-50 text-gray-700"
                                }`}
                              >
                                {cls.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend */}
      <div className="bg-white rounded-lg border border-gray-200 px-4 py-3 flex flex-wrap gap-4 text-xs text-gray-500">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-[#1a3a6a]/10 border border-[#1a3a6a]/30" />
          <span>Зададен клас</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-white border border-dashed border-gray-300" />
          <span>Свободен час</span>
        </div>
        <span className="text-gray-400">• Кликнете времето за редактиране</span>
      </div>
    </div>
  );
}
