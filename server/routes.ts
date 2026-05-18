import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

async function seedDatabase() {
  const existingSubjects = await storage.getSubjects();
  if (existingSubjects.length === 0) {
    const [db] = await Promise.all([
      import('./db').then(m => m.db)
    ]);
    const { subjects } = await import('@shared/schema');
    
    // Добавяме САМО Математика
    await db.insert(subjects).values([
      { name: "Математика" }
    ]);
  }
  
  // Добавяме теми по математика при първи път
  const existingThemes = await storage.getThemes();
  if (existingThemes.length === 0) {
    const [db] = await Promise.all([
      import('./db').then(m => m.db)
    ]);
    const { themes } = await import('@shared/schema');
    const classes = await storage.getClasses();
    
    // Намираме 5-ти и 6-ти клас по ID
    const class5 = classes.find(c => c.name.includes('5'));
    const class6 = classes.find(c => c.name.includes('6'));
    
    const themesToAdd = [];
    
    if (class5) {
      // Теми за 5-ти клас
      themesToAdd.push(
        { classId: class5.id, title: "Входно ниво" },
        { classId: class5.id, title: "Число. Цифра. Брой" },
        { classId: class5.id, title: "Събиране и изваждане до 10" },
        { classId: class5.id, title: "Събиране и изваждане до 20" },
        { classId: class5.id, title: "Събиране и изваждане до 100" },
        { classId: class5.id, title: "Естествени числа до 100" },
        { classId: class5.id, title: "Умножение и деление" },
        { classId: class5.id, title: "Таблица за умножение" }
      );
    }
    
    if (class6) {
      // Теми за 6-ти клас
      themesToAdd.push(
        { classId: class6.id, title: "Входно ниво" },
        { classId: class6.id, title: "Числата до 1000" },
        { classId: class6.id, title: "Събиране и изваждане до 1000" },
        { classId: class6.id, title: "Умножение на числа до 1000" },
        { classId: class6.id, title: "Деление на числа до 1000" },
        { classId: class6.id, title: "Дроби" },
        { classId: class6.id, title: "Десетични числа" },
        { classId: class6.id, title: "Мерни единици" },
        { classId: class6.id, title: "Геометрия" }
      );
    }
    
    if (themesToAdd.length > 0) {
      await db.insert(themes).values(themesToAdd);
    }
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Seed database initially
  seedDatabase().catch(console.error);

  // Classes
  app.get(api.classes.list.path, async (req, res) => {
    const data = await storage.getClasses();
    res.json(data);
  });

  app.post(api.classes.create.path, async (req, res) => {
    try {
      const input = api.classes.create.input.parse(req.body);
      const newClass = await storage.createClass(input);
      res.status(201).json(newClass);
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

  // Students
  app.get(api.students.list.path, async (req, res) => {
    const classId = req.query.classId ? Number(req.query.classId) : undefined;
    const data = await storage.getStudents(classId);
    res.json(data);
  });

  app.get(api.students.get.path, async (req, res) => {
    const student = await storage.getStudent(Number(req.params.id));
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    res.json(student);
  });

  app.post(api.students.create.path, async (req, res) => {
    try {
      const input = api.students.create.input.extend({
        number: z.coerce.number(),
        classId: z.coerce.number(),
        isSen: z.coerce.boolean().default(false)
      }).parse(req.body);
      const newStudent = await storage.createStudent(input);
      res.status(201).json(newStudent);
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
        date: z.coerce.date().optional()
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

  app.delete("/api/grades/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Невалидно ID" });
      await storage.deleteGrade(id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ message: "Грешка при изтриване" });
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
        date: z.coerce.date().optional()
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

  app.delete("/api/absences/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Невалидно ID" });
      await storage.deleteAbsence(id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ message: "Грешка при изтриване" });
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
        date: z.coerce.date().optional()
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

  app.delete("/api/remarks/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Невалидно ID" });
      await storage.deleteRemark(id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ message: "Грешка при изтриване" });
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

  // Themes
  app.get(api.themes.list.path, async (req, res) => {
    const classId = req.query.classId ? Number(req.query.classId) : undefined;
    const data = await storage.getThemes(classId);
    res.json(data);
  });

  app.post(api.themes.create.path, async (req, res) => {
    try {
      const input = api.themes.create.input.extend({
        classId: z.coerce.number(),
      }).parse(req.body);
      const newTheme = await storage.createTheme(input);
      res.status(201).json(newTheme);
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

  app.delete("/api/themes/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Невалидно ID" });
      await storage.deleteTheme(id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ message: "Грешка при изтриване" });
    }
  });

  return httpServer;
}
