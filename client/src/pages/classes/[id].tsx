import React, { useState } from "react";
import { useParams, Link } from "wouter";
import { Users, Plus, ArrowLeft, HeartPulse, MoreHorizontal } from "lucide-react";
import { useStudents, useCreateStudent } from "../../hooks/use-students";
import { useClasses } from "../../hooks/use-classes";
import { Modal } from "../../components/Modal";
import { cn } from "../../lib/utils";

export default function ClassDetails() {
  const params = useParams();
  const classId = Number(params.id);
  
  const { data: classes } = useClasses();
  const currentClass = classes?.find(c => c.id === classId);
  
  const { data: students, isLoading } = useStudents(classId);
  const createStudent = useCreateStudent();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    number: "",
    isSen: false
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createStudent.mutate({
      ...formData,
      number: Number(formData.number),
      classId: classId
    }, {
      onSuccess: () => {
        setIsModalOpen(false);
        setFormData({ firstName: "", lastName: "", number: "", isSen: false });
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
          <Link href="/" className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-primary transition-colors mb-2">
            <ArrowLeft className="w-4 h-4 mr-1" /> Към всички класове
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 font-display flex items-center gap-3">
            Клас: {currentClass?.name || "..."}
            <span className="bg-blue-100 text-blue-800 text-xs px-2.5 py-1 rounded-full font-bold">
              {students?.length || 0} ученици
            </span>
          </h1>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="btn btn-primary px-4 py-2.5"
        >
          <Plus className="w-4 h-4 mr-2" />
          Добави ученик
        </button>
      </div>

      <div className="card-panel">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-sm font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-4 px-6 w-16 text-center">№</th>
                <th className="py-4 px-6">Име и Фамилия</th>
                <th className="py-4 px-6 w-32 text-center">СОП</th>
                <th className="py-4 px-6 w-32 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students?.sort((a,b) => a.number - b.number).map((student) => (
                <tr key={student.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="py-4 px-6 text-center font-bold text-slate-400">
                    {student.number}
                  </td>
                  <td className="py-4 px-6">
                    <div className="font-semibold text-slate-900">{student.firstName} {student.lastName}</div>
                  </td>
                  <td className="py-4 px-6 text-center">
                    {student.isSen ? (
                      <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 text-xs px-2.5 py-1 rounded-full font-bold border border-amber-200">
                        <HeartPulse className="w-3.5 h-3.5" /> Да
                      </span>
                    ) : (
                      <span className="text-slate-300 text-sm">-</span>
                    )}
                  </td>
                  <td className="py-4 px-6 text-right">
                    <Link 
                      href={`/students/${student.id}`}
                      className="inline-flex items-center justify-center h-8 px-3 rounded-md text-sm font-medium bg-white border border-slate-200 text-primary shadow-sm hover:bg-primary hover:text-white hover:border-primary transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                    >
                      Дневник
                    </Link>
                  </td>
                </tr>
              ))}
              
              {students?.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-500">
                    В този клас все още няма добавени ученици.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Добавяне на ученик">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Име</label>
              <input 
                type="text" 
                className="input-field" 
                value={formData.firstName}
                onChange={(e) => setFormData({...formData, firstName: e.target.value})}
                required
              />
            </div>
            <div>
              <label className="form-label">Фамилия</label>
              <input 
                type="text" 
                className="input-field" 
                value={formData.lastName}
                onChange={(e) => setFormData({...formData, lastName: e.target.value})}
                required
              />
            </div>
          </div>
          <div>
            <label className="form-label">Номер в клас</label>
            <input 
              type="number" 
              min="1"
              max="50"
              className="input-field" 
              value={formData.number}
              onChange={(e) => setFormData({...formData, number: e.target.value})}
              required
            />
          </div>
          <div className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50 mt-2">
            <input 
              type="checkbox" 
              id="isSen"
              className="w-5 h-5 rounded text-primary focus:ring-primary border-slate-300"
              checked={formData.isSen}
              onChange={(e) => setFormData({...formData, isSen: e.target.checked})}
            />
            <label htmlFor="isSen" className="text-sm font-medium text-slate-800 cursor-pointer select-none">
              Ученик със специални образователни потребности (СОП)
            </label>
          </div>
          
          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary px-4 py-2">
              Отказ
            </button>
            <button type="submit" disabled={createStudent.isPending} className="btn btn-primary px-6 py-2">
              {createStudent.isPending ? "Запазване..." : "Запази"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
