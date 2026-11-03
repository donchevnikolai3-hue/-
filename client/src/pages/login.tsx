import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, LogIn, User } from "lucide-react";

export type Session =
  | { role: "teacher"; name: string; subjectIds: number[]; activeSubjectId?: number }
  | { role: "student"; studentId: number; classId: number; name: string; className: string };

interface Props { onLogin: (s: Session) => void; }

function normalize(s: string) {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

export function getSession(): Session | null {
  try {
    const raw = localStorage.getItem("dnevnik_session");
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function saveSession(s: Session) {
  localStorage.setItem("dnevnik_session", JSON.stringify(s));
}

export function clearSession() {
  localStorage.removeItem("dnevnik_session");
}

export default function LoginPage({ onLogin }: Props) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [pendingTeacherName, setPendingTeacherName] = useState<string | null>(null);
  const [selectedTeacherSubjects, setSelectedTeacherSubjects] = useState<number[]>([]);

  const { data: students = [] } = useQuery<any[]>({ queryKey: ["/api/students"] });
  const { data: classes = [] } = useQuery<any[]>({ queryKey: ["/api/classes"] });
  const { data: subjects = [] } = useQuery<any[]>({ queryKey: ["/api/subjects"] });

  function handleLogin() {
    if (pendingTeacherName) {
      if (selectedTeacherSubjects.length === 0) {
        setError("Избери поне един предмет.");
        return;
      }
      const session: Session = {
        role: "teacher",
        name: pendingTeacherName,
        subjectIds: selectedTeacherSubjects,
        activeSubjectId: selectedTeacherSubjects[0],
      };
      saveSession(session);
      onLogin(session);
      return;
    }

    const input = normalize(name);
    if (!input) return;

    if (input === "николай дончев") {
      const math = subjects.find((subject: any) => normalize(subject.name) === "математика");
      if (!math) {
        setError("Предметите още се зареждат. Опитай отново след малко.");
        return;
      }
      const session: Session = {
        role: "teacher",
        name: name.trim(),
        subjectIds: [math.id],
        activeSubjectId: math.id,
      };
      saveSession(session);
      onLogin(session);
      return;
    }

    if (input === "николай донков") {
      const nonMathSubjects = subjects.filter((subject: any) => normalize(subject.name) !== "математика");
      if (nonMathSubjects.length === 0) {
        setError("Предметите още се зареждат. Опитай отново след малко.");
        return;
      }
      setPendingTeacherName(name.trim());
      setSelectedTeacherSubjects(nonMathSubjects.map((subject: any) => subject.id));
      setError("");
      return;
    }

    // 1. Търсим ученик по пълно иmе (собствено + фамилия)
    const match = (students as any[]).find((s: any) => {
      return !s.supportOriginalStudentId && normalize(`${s.firstName} ${s.lastName}`) === input;
    });

    if (match) {
      const cls = (classes as any[]).find((c: any) => c.id === match.classId);
      const session: Session = {
        role: "student",
        studentId: match.id,
        classId: match.classId,
        name: `${match.firstName} ${match.lastName}`,
        className: cls?.name ?? "",
      };
      saveSession(session);
      onLogin(session);
      return;
    }

    setError("Не е намерено такова име в дневника.");
  }

  return (
    <div className="min-h-screen bg-[#f0f2f5] flex flex-col items-center justify-center p-4">
      {/* Лого */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 bg-[#1a3a6a] rounded-xl flex items-center justify-center shadow">
          <BookOpen className="w-6 h-6 text-white" />
        </div>
        <div>
          <div className="font-bold text-[#1a3a6a] text-2xl tracking-wide">НЕИСПУО</div>
          <div className="text-xs text-gray-500 mt-0.5">СУ „Константин Петканов" · Електронен дневник</div>
        </div>
      </div>

      {/* Карта за вход */}
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg border border-gray-200 p-8">
        <div className="flex items-center gap-2 mb-1">
          <User className="w-5 h-5 text-[#1a3a6a]" />
          <h1 className="text-lg font-bold text-gray-800">Вход в дневника</h1>
        </div>
        <p className="text-sm text-gray-500 mb-6">Въведете вашето пълно иmе</p>

        <input
          type="text"
          value={name}
          onChange={(e) => { setName(e.target.value); setError(""); setPendingTeacherName(null); }}
          onKeyDown={(e) => e.key === "Enter" && handleLogin()}
          placeholder="Собствено Фамилия"
          className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3a6a]/30 focus:border-[#1a3a6a] mb-3"
          autoFocus
          data-testid="input-login-name"
        />

        {pendingTeacherName && (
          <div className="mb-4 rounded-lg border border-blue-100 bg-blue-50/50 p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold text-[#1a3a6a]">Избери предметите, по които преподаваш</p>
              <button
                type="button"
                onClick={() => setSelectedTeacherSubjects(subjects.filter((subject: any) => normalize(subject.name) !== "математика").map((subject: any) => subject.id))}
                className="text-xs text-[#1a3a6a] underline"
              >
                Всички без математика
              </button>
            </div>
            <p className="mb-2 text-xs text-gray-500">
              Избрани {selectedTeacherSubjects.filter((id) => subjects.some((subject: any) => subject.id === id && normalize(subject.name) !== "математика")).length} от {subjects.filter((subject: any) => normalize(subject.name) !== "математика").length} предмета
            </p>
            <div className="max-h-[50vh] space-y-1 overflow-y-scroll border-y border-blue-100 py-1">
              {subjects.filter((subject: any) => normalize(subject.name) !== "математика").map((subject: any) => (
                <label key={subject.id} className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm text-gray-700 hover:bg-white">
                  <input
                    type="checkbox"
                    checked={selectedTeacherSubjects.includes(subject.id)}
                    onChange={(event) => setSelectedTeacherSubjects((current) =>
                      event.target.checked
                        ? [...current, subject.id]
                        : current.filter((id) => id !== subject.id)
                    )}
                  />
                  {subject.name}
                </label>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p className="text-xs text-red-600 mb-3 bg-red-50 rounded-lg px-3 py-2 border border-red-100">
            {error}
          </p>
        )}

        <button
          onClick={handleLogin}
          disabled={!name.trim() || (Boolean(pendingTeacherName) && selectedTeacherSubjects.length === 0)}
          data-testid="button-login-submit"
          className="w-full flex items-center justify-center gap-2 bg-[#1a3a6a] text-white text-sm font-medium rounded-lg py-3 hover:bg-[#162f57] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <LogIn className="w-4 h-4" />
          {pendingTeacherName ? "Продължи към дневника" : "Вход"}
        </button>
      </div>

      <p className="text-xs text-gray-400 mt-6">{new Date().getFullYear()}</p>
    </div>
  );
}
