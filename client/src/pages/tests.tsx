import React, { useState } from "react";
import { Plus, Calendar as CalIcon, BookOpen } from "lucide-react";
import { useTests, useCreateTest } from "../hooks/use-tests";
import { useSubjects } from "../hooks/use-subjects";
import { Modal } from "../components/Modal";
import { formatDate } from "../lib/utils";

export default function TestsPage() {
  const { data: tests, isLoading } = useTests();
  const { data: subjects } = useSubjects();
  const createTest = useCreateTest();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [subjectId, setSubjectId] = useState("");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createTest.mutate({
      subjectId: Number(subjectId),
      title,
      date
    }, {
      onSuccess: () => {
        setIsModalOpen(false);
        setTitle("");
      }
    });
  };

  if (isLoading) {
    return <div className="animate-pulse h-64 bg-slate-200/50 rounded-2xl w-full"></div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">График на тестовете</h1>
          <p className="text-slate-500 mt-1">Планирани контролни и класни работи</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="btn btn-primary px-4 py-2.5"
        >
          <Plus className="w-4 h-4 mr-2" />
          Добави тест
        </button>
      </div>

      <div className="card-panel p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-sm font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-4 px-6">Дата</th>
                <th className="py-4 px-6">Предмет</th>
                <th className="py-4 px-6 w-1/2">Тема / Заглавие</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tests?.sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map((test) => {
                const subject = subjects?.find(s => s.id === test.subjectId);
                const testDate = new Date(test.date);
                const isPast = testDate < new Date();
                
                return (
                  <tr key={test.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="py-4 px-6 font-semibold">
                      <div className={`flex items-center gap-2 ${isPast ? 'text-slate-400' : 'text-primary'}`}>
                        <CalIcon className="w-4 h-4" />
                        {formatDate(test.date)}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className={`font-medium ${isPast ? 'text-slate-500' : 'text-slate-800'}`}>
                        {subject?.name}
                      </div>
                    </td>
                    <td className={`py-4 px-6 ${isPast ? 'text-slate-500' : 'text-slate-700'}`}>
                      {test.title}
                      {isPast && <span className="ml-3 text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded font-bold">Минал</span>}
                    </td>
                  </tr>
                );
              })}
              
              {tests?.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-12 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center">
                      <BookOpen className="w-12 h-12 text-slate-300 mb-3" />
                      <p>Няма планирани тестове.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Добавяне на тест">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="form-label">Предмет</label>
            <select required value={subjectId} onChange={e => setSubjectId(e.target.value)} className="input-field">
              <option value="" disabled>Изберете предмет...</option>
              {subjects?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">Тема / Заглавие</label>
            <input 
              type="text" 
              required
              placeholder="напр. Входно ниво"
              value={title} 
              onChange={e => setTitle(e.target.value)} 
              className="input-field" 
            />
          </div>
          <div>
            <label className="form-label">Дата на провеждане</label>
            <input 
              type="date" 
              required 
              value={date} 
              onChange={e => setDate(e.target.value)} 
              className="input-field" 
            />
          </div>
          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary px-4 py-2">
              Отказ
            </button>
            <button type="submit" disabled={createTest.isPending} className="btn btn-primary px-6 py-2">
              {createTest.isPending ? "Запазване..." : "Запази"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
