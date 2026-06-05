import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useClasses } from "@/hooks/use-classes";
import { Trash2, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Schedule, Class } from "@shared/schema";

const DAYS = ["Понеделник", "Вторник", "Сряда", "Четвъртък", "Петък"];
const DAYS_SHORT = ["Пон", "Вт", "Ср", "Чет", "Пет"];

const DEFAULT_TIMES: Record<number, { from: string; to: string }> = {
  1: { from: "07:30", to: "08:10" },
  2: { from: "08:20", to: "09:00" },
  3: { from: "09:10", to: "09:50" },
  4: { from: "10:10", to: "10:50" },
  5: { from: "11:00", to: "11:40" },
  6: { from: "11:50", to: "12:30" },
  7: { from: "12:40", to: "13:20" },
};

const PERIODS = [1, 2, 3, 4, 5, 6, 7];

export default function SchedulePage() {
  const { toast } = useToast();
  const { data: classes } = useClasses();
  const { data: scheduleEntries = [] } = useQuery<Schedule[]>({
    queryKey: ["/api/schedule"],
  });

  // Custom times per period (stored in state, initialized from defaults)
  const [periodTimes, setPeriodTimes] = useState<Record<number, { from: string; to: string }>>(
    () => ({ ...DEFAULT_TIMES })
  );
  const [editingTime, setEditingTime] = useState<number | null>(null);

  // Active cell selection
  const [activeCell, setActiveCell] = useState<{ day: number; period: number } | null>(null);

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
    if (activeCell?.day === day && activeCell?.period === period) {
      setActiveCell(null);
    } else {
      setActiveCell({ day, period });
    }
  };

  const handleSelectClass = (classId: number | null) => {
    if (!activeCell) return;
    const times = periodTimes[activeCell.period] ?? DEFAULT_TIMES[activeCell.period];
    if (classId === null) {
      const entry = getEntry(activeCell.day, activeCell.period);
      if (entry) deleteMutation.mutate(entry.id);
      setActiveCell(null);
    } else {
      upsertMutation.mutate({
        classId,
        dayOfWeek: activeCell.day,
        periodNumber: activeCell.period,
        timeFrom: times.from,
        timeTo: times.to,
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg border border-gray-200 px-4 py-3">
        <h1 className="text-base font-bold text-[#1a3a6a]">Моето разписание</h1>
        <p className="text-xs text-gray-500 mt-0.5">Натиснете клетка за да зададете клас на съответния час</p>
      </div>

      {/* Timetable grid */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[500px]">
            <thead>
              <tr className="bg-[#1a3a6a] text-white">
                <th className="px-3 py-2.5 text-left text-xs font-medium w-28">
                  <div className="flex items-center gap-1"><Clock className="w-3 h-3" /> Час</div>
                </th>
                {DAYS.map((d, i) => (
                  <th key={d} className="px-2 py-2.5 text-center text-xs font-medium">
                    <span className="hidden sm:inline">{d}</span>
                    <span className="sm:hidden">{DAYS_SHORT[i]}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {PERIODS.map((period) => {
                const times = periodTimes[period] ?? DEFAULT_TIMES[period];
                return (
                  <tr key={period} className="hover:bg-gray-50/30">
                    {/* Period header */}
                    <td className="px-3 py-2 bg-gray-50 border-r border-gray-100">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-[#1a3a6a]">{period}. час</span>
                        {editingTime === period ? (
                          <div className="flex flex-col gap-1 mt-1" onClick={e => e.stopPropagation()}>
                            <input type="time" value={times.from}
                              onChange={e => setPeriodTimes(p => ({ ...p, [period]: { ...times, from: e.target.value } }))}
                              className="text-[10px] border border-gray-200 rounded px-1 py-0.5 w-full" />
                            <input type="time" value={times.to}
                              onChange={e => setPeriodTimes(p => ({ ...p, [period]: { ...times, to: e.target.value } }))}
                              className="text-[10px] border border-gray-200 rounded px-1 py-0.5 w-full" />
                            <button onClick={() => setEditingTime(null)}
                              className="text-[10px] text-[#1a3a6a] underline">Готово</button>
                          </div>
                        ) : (
                          <button onClick={() => setEditingTime(period)}
                            className="text-[10px] text-gray-400 hover:text-[#1a3a6a] text-left transition-colors mt-0.5">
                            {times.from}–{times.to}
                          </button>
                        )}
                      </div>
                    </td>

                    {/* Day cells */}
                    {[1, 2, 3, 4, 5].map((day) => {
                      const entry = getEntry(day, period);
                      const isActive = activeCell?.day === day && activeCell?.period === period;
                      return (
                        <td key={day} className="px-2 py-2 text-center relative">
                          <button
                            onClick={() => handleCellClick(day, period)}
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
                              <span className="text-blue-400">↓ избери</span>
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
                );
              })}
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
        <span className="text-gray-400">• Кликнете часа за промяна на времето</span>
      </div>
    </div>
  );
}
