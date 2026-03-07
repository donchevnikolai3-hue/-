import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

async function seedDatabase() {
  const existingStudents = await storage.getStudents();
  if (existingStudents.length === 0) {
    const [db] = await Promise.all([
      import('./db').then(m => m.db)
    ]);
    const { students, subjects, grades, absences, remarks } = await import('@shared/schema');
    
    // Insert subjects
    const insertedSubjects = await db.insert(subjects).values([
      { name: "Български език и литература" },
      { name: "Математика" },
      { name: "Английски език" },
      { name: "История и цивилизации" },
      { name: "География и икономика" },
      { name: "Информатика" }
    ]).returning();

    // Insert students
    const insertedStudents = await db.insert(students).values([
      { firstName: "Иван", lastName: "Иванов", number: 12, className: "10 А" },
      { firstName: "Мария", lastName: "Петрова", number: 15, className: "10 А" },
      { firstName: "Георги", lastName: "Георгиев", number: 5, className: "10 А" },
      { firstName: "Елена", lastName: "Стоянова", number: 8, className: "10 Б" }
    ]).returning();

    // Insert some example grades, absences and remarks
    if (insertedStudents.length > 0 && insertedSubjects.length > 0) {
      await db.insert(grades).values([
        { studentId: insertedStudents[0].id, subjectId: insertedSubjects[0].id, value: 5, type: "Текуща" },
        { studentId: insertedStudents[0].id, subjectId: insertedSubjects[1].id, value: 6, type: "Текуща" },
        { studentId: insertedStudents[1].id, subjectId: insertedSubjects[2].id, value: 4, type: "Текуща" }
      ]);

      await db.insert(absences).values([
        { studentId: insertedStudents[0].id, subjectId: insertedSubjects[1].id, value: "1", isExcused: false },
        { studentId: insertedStudents[2].id, subjectId: insertedSubjects[0].id, value: "1/3", isExcused: true }
      ]);

      await db.insert(remarks).values([
        { studentId: insertedStudents[0].id, subjectId: insertedSubjects[1].id, content: "Без домашно" }
      ]);
    }
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Seed database initially
  seedDatabase().catch(console.error);

  // Students
  app.get(api.students.list.path, async (req, res) => {
    const data = await storage.getStudents();
    res.json(data);
  });

  app.get(api.students.get.path, async (req, res) => {
    const student = await storage.getStudent(Number(req.params.id));
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    res.json(student);
  });

  // Subjects
  app.get(api.subjects.list.path, async (req, res) => {
    const data = await storage.getSubjects();
    res.json(data);
  });

  // Grades
  app.get(api.grades.list.path, async (req, res) => {
    const studentId = req.query.studentId ? Number(req.query.studentId) : undefined;
    const data = await storage.getGrades(studentId);
    res.json(data);
  });

  app.post(api.grades.create.path, async (req, res) => {
    try {
      const input = api.grades.create.input.extend({
        studentId: z.coerce.number(),
        subjectId: z.coerce.number(),
        value: z.coerce.number(),
      }).parse(req.body);
      const newGrade = await storage.createGrade(input);
      res.status(201).json(newGrade);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      res.status(500).json({ message: "Internal Error" });
    }
  });

  // Absences
  app.get(api.absences.list.path, async (req, res) => {
    const studentId = req.query.studentId ? Number(req.query.studentId) : undefined;
    const data = await storage.getAbsences(studentId);
    res.json(data);
  });

  app.post(api.absences.create.path, async (req, res) => {
    try {
      const input = api.absences.create.input.extend({
        studentId: z.coerce.number(),
        subjectId: z.coerce.number(),
      }).parse(req.body);
      const newAbsence = await storage.createAbsence(input);
      res.status(201).json(newAbsence);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      res.status(500).json({ message: "Internal Error" });
    }
  });

  app.put(api.absences.update.path, async (req, res) => {
    try {
      const input = api.absences.update.input.parse(req.body);
      const updated = await storage.updateAbsence(Number(req.params.id), input);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      res.status(500).json({ message: "Internal Error" });
    }
  });

  // Remarks
  app.get(api.remarks.list.path, async (req, res) => {
    const studentId = req.query.studentId ? Number(req.query.studentId) : undefined;
    const data = await storage.getRemarks(studentId);
    res.json(data);
  });

  app.post(api.remarks.create.path, async (req, res) => {
    try {
      const input = api.remarks.create.input.extend({
        studentId: z.coerce.number(),
        subjectId: z.coerce.number(),
      }).parse(req.body);
      const newRemark = await storage.createRemark(input);
      res.status(201).json(newRemark);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      res.status(500).json({ message: "Internal Error" });
    }
  });

  // Tests
  app.get(api.tests.list.path, async (req, res) => {
    const data = await storage.getTests();
    res.json(data);
  });

  app.post(api.tests.create.path, async (req, res) => {
    try {
      const input = api.tests.create.input.extend({
        subjectId: z.coerce.number(),
        date: z.coerce.date(),
      }).parse(req.body);
      const newTest = await storage.createTest(input);
      res.status(201).json(newTest);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      res.status(500).json({ message: "Internal Error" });
    }
  });

  return httpServer;
}
