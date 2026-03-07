import React, { useState } from "react";
import { useParams, Link } from "wouter";
import { ArrowLeft, User, HeartPulse, Plus, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { useStudent } from "../../hooks/use-students";
import { useClasses } from "../../hooks/use-classes";
import { useSubjects } from "../../hooks/use-subjects";
import { useGrades, useCreateGrade } from "../../hooks/use-grades";
import { useAbsences, useCreateAbsence, useUpdateAbsence } from "../../hooks/use-absences";
import { useRemarks, useCreateRemark } from "../../hooks/use-remarks";
import { Modal } from "../../components/Modal";
import { GradeBadge } from "../../components/GradeBadge";
import { formatDate, cn } from "../../lib/utils";

type Tab = "grades" | "absences" | "remarks";

export default function StudentProfile() {
  const params = useParams();
  const studentId = Number(params.id);
  
  const { data: student, isLoading: studentLoading } = useStudent(studentId);
  const { data: classes } = useClasses();
  const studentClass = classes?.find(c => c.id === student?.classId);
  const { data: subjects } = useSubjects();
  
  const { data: grades } = useGrades(studentId);
  const { data: absences } = useAbsences(studentId);
  const { data: remarks } = useRemarks(studentId);

  const createGrade = useCreateGrade();
  const createAbsence = useCreateAbsence();
  const updateAbsence = useUpdateAbsence();
  const createRemark = useCreateRemark();

  const [activeTab, setActiveTab] = useState<Tab>("grades");
  
  // Modals state
  const [gradeModal, setGradeModal] = useState(false);
  const [absenceModal, setAbsenceModal] = useState(false);
  const [remarkModal, setRemarkModal] = useState(false);

  // Forms state
  const [subjectId, setSubjectId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  // Grade Form specific
  const [gradeVal, setGradeVal] = useState("6");
  const [gradeType, setGradeType] = useState("Текуща");
  const [evalType, setEvalType] = useState("Контролно");

  // Absence Form specific
  const [absVal, setAbsVal] = useState("1");
  const [isExcused, setIsExcused] = useState(false);

  // Remark Form specific
  const [remarkContent, setRemarkContent] = useState("");

  if (studentLoading) {
    return <div className="animate-pulse h-64 bg-slate-200/50 rounded-2xl w-full"></div>;
  }

  if (!student) {
    return <div className="text-center py-20 text-slate-500">Ученикът не е намерен.</div>;
  }

  const handleCreateGrade = (e: React.FormEvent) => {
    e.preventDefault();
    createGrade.mutate({
      studentId,
      subjectId: Number(subjectId),
      value: Number(gradeVal),
      type: gradeType,
      evaluationType: evalType,
      date: date
    }, {
      onSuccess: () => setGradeModal(false)
    });
  };

  const handleCreateAbsence = (e: React.FormEvent) => {
    e.preventDefault();
    createAbsence.mutate({
      studentId,
      subjectId: Number(subjectId),
      value: absVal,
      isExcused,
      date: date
    }, {
      onSuccess: () => setAbsenceModal(false)
    });
  };

  const handleCreateRemark = (e: React.FormEvent) => {
    e.preventDefault();
    createRemark.mutate({
      studentId,
      subjectId: Number(subjectId),
      content: remarkContent,
      date: date
    }, {
      onSuccess: () => {
        setRemarkModal(false);
        setRemarkContent("");
      }
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="mb-6">
        <Link href={`/classes/${student.classId}`} className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-primary transition-colors mb-4">
          <ArrowLeft className="w-4 h-4 mr-1" /> Назад към класа
        </Link>
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <div className="h-20 w-20 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 shrink-0 border-4 border-white shadow-md">
            <User className="w-10 h-10" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display flex items-center gap-3">
              {student.firstName} {student.lastName}
            </h1>
            <div className="flex flex-wrap items-center gap-3 mt-3 text-sm font-medium">
              <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full border border-slate-200">Клас: {studentClass?.name}</span>
              <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full border border-slate-200">№ {student.number}</span>
              {student.isSen && (
                <span className="px-3 py-1 inline-flex items-center gap-1.5 bg-amber-50 text-amber-700 rounded-full border border-amber-200">
                  <HeartPulse className="w-4 h-4" /> СОП
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center border-b border-slate-200 overflow-x-auto no-scrollbar">
        <button 
          onClick={() => setActiveTab("grades")}
          className={cn("px-6 py-4 font-bold text-sm border-b-2 transition-colors whitespace-nowrap", activeTab === "grades" ? "border-primary text-primary" : "border-transparent text-slate-500 hover:text-slate-800")}
        >
          Оценки
        </button>
        <button 
          onClick={() => setActiveTab("absences")}
          className={cn("px-6 py-4 font-bold text-sm border-b-2 transition-colors whitespace-nowrap", activeTab === "absences" ? "border-primary text-primary" : "border-transparent text-slate-500 hover:text-slate-800")}
        >
          Отсъствия
        </button>
        <button 
          onClick={() => setActiveTab("remarks")}
          className={cn("px-6 py-4 font-bold text-sm border-b-2 transition-colors whitespace-nowrap", activeTab === "remarks" ? "border-primary text-primary" : "border-transparent text-slate-500 hover:text-slate-800")}
        >
          Забележки
        </button>
      </div>

      {/* TABS CONTENT */}
      <div className="card-panel min-h-[400px]">
        {/* GRADES TAB */}
        {activeTab === "grades" && (
          <div className="animate-fade-in">
            <div className="p-4 sm:p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="text-lg font-bold text-slate-800">Всички оценки</h2>
              <button onClick={() => setGradeModal(true)} className="btn btn-primary px-4 py-2 text-sm">
                <Plus className="w-4 h-4 mr-2" /> Добави оценка
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-white border-b border-slate-100 text-slate-500">
                    <th className="py-3 px-6 font-semibold">Предмет</th>
                    <th className="py-3 px-6 font-semibold">Оценка</th>
                    <th className="py-3 px-6 font-semibold">Тип</th>
                    <th className="py-3 px-6 font-semibold">Вид изпитване</th>
                    <th className="py-3 px-6 font-semibold text-right">Дата</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {grades?.sort((a,b) => new Date(b.date!).getTime() - new Date(a.date!).getTime()).map(grade => {
                    const subject = subjects?.find(s => s.id === grade.subjectId);
                    return (
                      <tr key={grade.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-4 px-6 font-medium text-slate-800">{subject?.name}</td>
                        <td className="py-4 px-6"><GradeBadge value={grade.value} /></td>
                        <td className="py-4 px-6 text-slate-600">{grade.type}</td>
                        <td className="py-4 px-6 text-slate-600">{grade.evaluationType}</td>
                        <td className="py-4 px-6 text-right text-slate-500">{formatDate(grade.date!)}</td>
                      </tr>
                    );
                  })}
                  {!grades?.length && (
                    <tr><td colSpan={5} className="py-12 text-center text-slate-500">Няма въведени оценки.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ABSENCES TAB */}
        {activeTab === "absences" && (
          <div className="animate-fade-in">
            <div className="p-4 sm:p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="text-lg font-bold text-slate-800">Отсъствия</h2>
              <button onClick={() => setAbsenceModal(true)} className="btn btn-primary px-4 py-2 text-sm">
                <Plus className="w-4 h-4 mr-2" /> Добави отсъствие
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-white border-b border-slate-100 text-slate-500">
                    <th className="py-3 px-6 font-semibold">Предмет</th>
                    <th className="py-3 px-6 font-semibold">Стойност</th>
                    <th className="py-3 px-6 font-semibold">Статус</th>
                    <th className="py-3 px-6 font-semibold text-right">Дата</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {absences?.sort((a,b) => new Date(b.date!).getTime() - new Date(a.date!).getTime()).map(abs => {
                    const subject = subjects?.find(s => s.id === abs.subjectId);
                    return (
                      <tr key={abs.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-4 px-6 font-medium text-slate-800">{subject?.name}</td>
                        <td className="py-4 px-6 font-bold text-slate-700">{abs.value}</td>
                        <td className="py-4 px-6">
                          {abs.isExcused ? (
                            <span className="inline-flex items-center text-green-600 bg-green-50 px-2 py-1 rounded text-xs font-bold border border-green-200">
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Извинено
                            </span>
                          ) : (
                            <div className="flex items-center gap-3">
                              <span className="inline-flex items-center text-red-600 bg-red-50 px-2 py-1 rounded text-xs font-bold border border-red-200">
                                <XCircle className="w-3.5 h-3.5 mr-1" /> Неизвинено
                              </span>
                              <button 
                                onClick={() => updateAbsence.mutate({ id: abs.id, isExcused: true })}
                                disabled={updateAbsence.isPending}
                                className="text-xs font-semibold text-primary hover:underline"
                              >
                                Извини
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-6 text-right text-slate-500">{formatDate(abs.date!)}</td>
                      </tr>
                    );
                  })}
                  {!absences?.length && (
                    <tr><td colSpan={4} className="py-12 text-center text-slate-500">Няма въведени отсъствия.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* REMARKS TAB */}
        {activeTab === "remarks" && (
          <div className="animate-fade-in">
            <div className="p-4 sm:p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="text-lg font-bold text-slate-800">Забележки</h2>
              <button onClick={() => setRemarkModal(true)} className="btn btn-primary px-4 py-2 text-sm">
                <Plus className="w-4 h-4 mr-2" /> Добави забележка
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-white border-b border-slate-100 text-slate-500">
                    <th className="py-3 px-6 font-semibold">Предмет</th>
                    <th className="py-3 px-6 font-semibold">Съдържание</th>
                    <th className="py-3 px-6 font-semibold text-right">Дата</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {remarks?.sort((a,b) => new Date(b.date!).getTime() - new Date(a.date!).getTime()).map(remark => {
                    const subject = subjects?.find(s => s.id === remark.subjectId);
                    return (
                      <tr key={remark.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-4 px-6 font-medium text-slate-800 whitespace-nowrap">{subject?.name}</td>
                        <td className="py-4 px-6">
                          <div className="flex items-start gap-2">
                            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                            <span className="text-slate-700">{remark.content}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right text-slate-500 whitespace-nowrap">{formatDate(remark.date!)}</td>
                      </tr>
                    );
                  })}
                  {!remarks?.length && (
                    <tr><td colSpan={3} className="py-12 text-center text-slate-500">Няма въведени забележки.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* MODALS */}
      <Modal isOpen={gradeModal} onClose={() => setGradeModal(false)} title="Нанасяне на оценка">
        <form onSubmit={handleCreateGrade} className="space-y-4">
          <div>
            <label className="form-label">Предмет</label>
            <select required value={subjectId} onChange={e => setSubjectId(e.target.value)} className="input-field">
              <option value="" disabled>Изберете предмет...</option>
              {subjects?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Оценка</label>
              <select required value={gradeVal} onChange={e => setGradeVal(e.target.value)} className="input-field">
                <option value="6">Отличен (6)</option>
                <option value="5">Много добър (5)</option>
                <option value="4">Добър (4)</option>
                <option value="3">Среден (3)</option>
                <option value="2">Слаб (2)</option>
              </select>
            </div>
            <div>
              <label className="form-label">Дата</label>
              <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="input-field" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Тип на оценката</label>
              <select required value={gradeType} onChange={e => setGradeType(e.target.value)} className="input-field">
                <option value="Текуща">Текуща</option>
                <option value="Срочна">Срочна</option>
                <option value="Годишна">Годишна</option>
              </select>
            </div>
            <div>
              <label className="form-label">Вид изпитване</label>
              <select required value={evalType} onChange={e => setEvalType(e.target.value)} className="input-field">
                <option value="Контролно">Контролно</option>
                <option value="Устно изпитване">Устно изпитване</option>
                <option value="Домашно">Домашно</option>
                <option value="Проект">Проект</option>
                <option value="Класно">Класно</option>
                <option value="Друго">Друго</option>
              </select>
            </div>
          </div>
          <div className="pt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setGradeModal(false)} className="btn btn-secondary px-4 py-2">Отказ</button>
            <button type="submit" disabled={createGrade.isPending} className="btn btn-primary px-6 py-2">Запази</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={absenceModal} onClose={() => setAbsenceModal(false)} title="Нанасяне на отсъствие">
        <form onSubmit={handleCreateAbsence} className="space-y-4">
          <div>
            <label className="form-label">Предмет</label>
            <select required value={subjectId} onChange={e => setSubjectId(e.target.value)} className="input-field">
              <option value="" disabled>Изберете предмет...</option>
              {subjects?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Стойност</label>
              <select required value={absVal} onChange={e => setAbsVal(e.target.value)} className="input-field">
                <option value="1">Целодневно (1)</option>
                <option value="1/3">Закъснение (1/3)</option>
                <option value="1/2">Половинка (1/2)</option>
              </select>
            </div>
            <div>
              <label className="form-label">Дата</label>
              <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="input-field" />
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50 mt-2">
            <input 
              type="checkbox" 
              id="isExcused"
              className="w-5 h-5 rounded text-primary focus:ring-primary border-slate-300"
              checked={isExcused}
              onChange={(e) => setIsExcused(e.target.checked)}
            />
            <label htmlFor="isExcused" className="text-sm font-medium text-slate-800 cursor-pointer select-none">
              Извинено отсъствие
            </label>
          </div>
          <div className="pt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setAbsenceModal(false)} className="btn btn-secondary px-4 py-2">Отказ</button>
            <button type="submit" disabled={createAbsence.isPending} className="btn btn-primary px-6 py-2">Запази</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={remarkModal} onClose={() => setRemarkModal(false)} title="Нанасяне на забележка">
        <form onSubmit={handleCreateRemark} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="form-label">Предмет</label>
              <select required value={subjectId} onChange={e => setSubjectId(e.target.value)} className="input-field">
                <option value="" disabled>Изберете предмет...</option>
                {subjects?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Дата</label>
              <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="input-field" />
            </div>
          </div>
          <div>
            <label className="form-label">Текст на забележката</label>
            <textarea 
              required 
              rows={4}
              value={remarkContent} 
              onChange={e => setRemarkContent(e.target.value)} 
              className="input-field py-3 resize-none h-auto"
              placeholder="Опишете провинението или ситуацията..."
            ></textarea>
          </div>
          <div className="pt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setRemarkModal(false)} className="btn btn-secondary px-4 py-2">Отказ</button>
            <button type="submit" disabled={createRemark.isPending} className="btn btn-primary px-6 py-2">Запази</button>
          </div>
        </form>
      </Modal>

    </div>
  );
}
