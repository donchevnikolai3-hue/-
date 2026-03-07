import React, { useState } from "react";
import { Link } from "wouter";
import { Users, Plus, BookOpen, ChevronRight } from "lucide-react";
import { useClasses, useCreateClass } from "../hooks/use-classes";
import { Modal } from "../components/Modal";

export default function Dashboard() {
  const { data: classes, isLoading } = useClasses();
  const createClass = useCreateClass();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newClassName, setNewClassName] = useState("");

  const handleCreateClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    
    createClass.mutate({ name: newClassName }, {
      onSuccess: () => {
        setIsModalOpen(false);
        setNewClassName("");
      }
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Класове</h1>
          <p className="text-slate-500 mt-1">Управление на вашите класове и ученици</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="btn btn-primary px-4 py-2.5"
        >
          <Plus className="w-4 h-4 mr-2" />
          Добави клас
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {classes?.map((cls, i) => (
          <Link 
            key={cls.id} 
            href={`/classes/${cls.id}`}
            className={`card-panel group block hover:shadow-md hover:border-primary/30 transition-all duration-300 hover:-translate-y-1 stagger-${(i % 5) + 1}`}
          >
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-blue-50 text-primary rounded-xl group-hover:bg-primary group-hover:text-white transition-colors">
                  <BookOpen className="w-6 h-6" />
                </div>
                <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-primary transition-colors translate-x-0 group-hover:translate-x-1" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-1">{cls.name}</h3>
              <div className="flex items-center text-sm text-slate-500 mt-4 font-medium">
                <Users className="w-4 h-4 mr-1.5" />
                Преглед на учениците
              </div>
            </div>
          </Link>
        ))}
        
        {classes?.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-dashed border-slate-300 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4 text-slate-400">
              <BookOpen className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Нямате добавени класове</h3>
            <p className="text-slate-500 mt-2 max-w-md">Създайте първия си клас, за да започнете да добавяте ученици и да нанасяте оценки.</p>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="btn btn-secondary mt-6 px-4 py-2"
            >
              <Plus className="w-4 h-4 mr-2" />Създаване на клас
            </button>
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Добавяне на нов клас">
        <form onSubmit={handleCreateClass} className="space-y-4">
          <div>
            <label className="form-label">Име на класа (напр. 10 "А")</label>
            <input 
              type="text" 
              className="input-field" 
              placeholder="Въведете име..."
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary px-4 py-2">
              Отказ
            </button>
            <button type="submit" disabled={createClass.isPending} className="btn btn-primary px-6 py-2">
              {createClass.isPending ? "Запазване..." : "Запази"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
