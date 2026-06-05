import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

async function migrateDatabase() {
  const { pool } = await import('./db');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schedule (
      id SERIAL PRIMARY KEY,
      class_id INTEGER NOT NULL,
      day_of_week INTEGER NOT NULL,
      period_number INTEGER NOT NULL,
      time_from TEXT NOT NULL,
      time_to TEXT NOT NULL
    )
  `);
}

async function seedDatabase() {
  const { db } = await import('./db');
  const schema = await import('@shared/schema');
  const { SEED_CLASSES, SEED_STUDENTS } = await import('./seed-data');

  // Seed subjects
  const existingSubjects = await storage.getSubjects();
  if (existingSubjects.length === 0) {
    await db.insert(schema.subjects).values([{ name: "Математика" }]);
  }

  // Seed classes and students
  const existingClasses = await storage.getClasses();
  if (existingClasses.length === 0) {
    // Insert classes
    const insertedClasses = await db.insert(schema.classes)
      .values(SEED_CLASSES.map(name => ({ name })))
      .returning();

    // Build name → id map
    const classMap: Record<string, number> = {};
    insertedClasses.forEach(c => { classMap[c.name] = c.id; });

    // Insert students
    const studentRows = SEED_STUDENTS
      .filter(s => classMap[s.className])
      .map(s => ({
        firstName: s.firstName,
        lastName: s.lastName || '-',
        number: s.number,
        classId: classMap[s.className],
        isSen: s.isSen,
      }));

    if (studentRows.length > 0) {
      await db.insert(schema.students).values(studentRows);
    }
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Migrate then seed
  migrateDatabase().then(() => seedDatabase()).catch(console.error);

  // Temporary bulk import endpoint (for prod sync)
  app.post("/api/admin/import", async (req, res) => {
    try {
      const { classes: cls, students: stu, subjects: subj, grades: gr, absences: abs, remarks: rem, themes: th } = req.body;
      const { db } = await import('./db');
      const schema = await import('@shared/schema');
      if (subj?.length) await db.insert(schema.subjects).values(subj).onConflictDoNothing();
      if (cls?.length) await db.insert(schema.classes).values(cls).onConflictDoNothing();
      if (stu?.length) await db.insert(schema.students).values(stu).onConflictDoNothing();
      if (gr?.length) await db.insert(schema.grades).values(gr).onConflictDoNothing();
      if (abs?.length) await db.insert(schema.absences).values(abs).onConflictDoNothing();
      if (rem?.length) await db.insert(schema.remarks).values(rem).onConflictDoNothing();
      if (th?.length) await db.insert(schema.themes).values(th).onConflictDoNothing();
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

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

  // Schedule
  app.get("/api/schedule", async (_req, res) => {
    const data = await storage.getSchedule();
    res.json(data);
  });

  app.post("/api/schedule", async (req, res) => {
    try {
      const input = z.object({
        classId: z.coerce.number(),
        dayOfWeek: z.coerce.number().min(1).max(5),
        periodNumber: z.coerce.number().min(1).max(8),
        timeFrom: z.string(),
        timeTo: z.string(),
      }).parse(req.body);
      const entry = await storage.upsertScheduleEntry(input);
      res.status(201).json(entry);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Internal Error" });
    }
  });

  app.delete("/api/schedule/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Невалидно ID" });
      await storage.deleteScheduleEntry(id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ message: "Грешка при изтриване" });
    }
  });

  return httpServer;
}
