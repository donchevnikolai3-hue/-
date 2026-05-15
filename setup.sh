#!/bin/bash
  # Е-Дневник НЕИСПУО - Setup Script
  # Копирай целия скрипт, запази го като setup.sh
  # После изпълни: bash setup.sh

  set -e
  echo "Създаване на файловете..."

  mkdir -p shared
cat > 'shared/schema.ts' << 'EDNEVNIK_EOF_6IP2SH'
import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const classes = pgTable("classes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
});

export const students = pgTable("students", {
  id: serial("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  number: integer("number").notNull(),
  classId: integer("class_id").notNull(),
  isSen: boolean("is_sen").default(false),
});

export const subjects = pgTable("subjects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
});

export const grades = pgTable("grades", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull(),
  subjectId: integer("subject_id").notNull(),
  value: integer("value").notNull(), // 2 to 6
  type: text("type").notNull(), // Текуща, Срочна, Годишна
  evaluationType: text("evaluation_type").notNull(), // Контролно, Устно изпитване, Домашно, Проект и др.
  comment: text("comment"), // Коментар към оценката
  date: timestamp("date").defaultNow(),
});

export const absences = pgTable("absences", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull(),
  subjectId: integer("subject_id").notNull(),
  value: text("value").notNull(), // "1", "1/3", "1/2"
  isExcused: boolean("is_excused").default(false),
  date: timestamp("date").defaultNow(),
});

export const remarks = pgTable("remarks", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull(),
  subjectId: integer("subject_id").notNull(),
  content: text("content").notNull(),
  date: timestamp("date").defaultNow(),
});

export const tests = pgTable("tests", {
  id: serial("id").primaryKey(),
  subjectId: integer("subject_id").notNull(),
  title: text("title").notNull(),
  date: timestamp("date").notNull(),
});

export const themes = pgTable("themes", {
  id: serial("id").primaryKey(),
  classId: integer("class_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
});

export const insertClassSchema = createInsertSchema(classes).omit({ id: true });
export const insertStudentSchema = createInsertSchema(students).omit({ id: true });
export const insertSubjectSchema = createInsertSchema(subjects).omit({ id: true });
export const insertGradeSchema = createInsertSchema(grades).omit({ id: true }).extend({
  date: z.coerce.date().optional()
});
export const insertAbsenceSchema = createInsertSchema(absences).omit({ id: true }).extend({
  date: z.coerce.date().optional()
});
export const insertRemarkSchema = createInsertSchema(remarks).omit({ id: true }).extend({
  date: z.coerce.date().optional()
});
export const insertTestSchema = createInsertSchema(tests).omit({ id: true }).extend({
  date: z.coerce.date()
});
export const insertThemeSchema = createInsertSchema(themes).omit({ id: true });

export type Class = typeof classes.$inferSelect;
export type Student = typeof students.$inferSelect;
export type Subject = typeof subjects.$inferSelect;
export type Grade = typeof grades.$inferSelect;
export type Absence = typeof absences.$inferSelect;
export type Remark = typeof remarks.$inferSelect;
export type Test = typeof tests.$inferSelect;
export type Theme = typeof themes.$inferSelect;

export type InsertClass = z.infer<typeof insertClassSchema>;
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type InsertSubject = z.infer<typeof insertSubjectSchema>;
export type InsertGrade = z.infer<typeof insertGradeSchema>;
export type InsertAbsence = z.infer<typeof insertAbsenceSchema>;
export type InsertRemark = z.infer<typeof insertRemarkSchema>;
export type InsertTest = z.infer<typeof insertTestSchema>;
export type InsertTheme = z.infer<typeof insertThemeSchema>;

EDNEVNIK_EOF_6IP2SH

mkdir -p shared
cat > 'shared/routes.ts' << 'EDNEVNIK_EOF_ZXUKFB'
import { z } from 'zod';
import { 
  insertClassSchema,
  insertStudentSchema, 
  insertSubjectSchema, 
  insertGradeSchema, 
  insertAbsenceSchema, 
  insertRemarkSchema, 
  insertTestSchema,
  insertThemeSchema,
  classes, students, subjects, grades, absences, remarks, tests, themes
} from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  classes: {
    list: {
      method: 'GET' as const,
      path: '/api/classes' as const,
      responses: {
        200: z.array(z.custom<typeof classes.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/classes' as const,
      input: insertClassSchema,
      responses: {
        201: z.custom<typeof classes.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  students: {
    list: {
      method: 'GET' as const,
      path: '/api/students' as const,
      input: z.object({
        classId: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof students.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/students' as const,
      input: insertStudentSchema,
      responses: {
        201: z.custom<typeof students.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/students/:id' as const,
      responses: {
        200: z.custom<typeof students.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },
  subjects: {
    list: {
      method: 'GET' as const,
      path: '/api/subjects' as const,
      responses: {
        200: z.array(z.custom<typeof subjects.$inferSelect>()),
      },
    }
  },
  grades: {
    list: {
      method: 'GET' as const,
      path: '/api/grades' as const,
      input: z.object({
        studentId: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof grades.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/grades' as const,
      input: insertGradeSchema,
      responses: {
        201: z.custom<typeof grades.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  absences: {
    list: {
      method: 'GET' as const,
      path: '/api/absences' as const,
      input: z.object({
        studentId: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof absences.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/absences' as const,
      input: insertAbsenceSchema,
      responses: {
        201: z.custom<typeof absences.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/absences/:id' as const,
      input: insertAbsenceSchema.partial(),
      responses: {
        200: z.custom<typeof absences.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
  },
  remarks: {
    list: {
      method: 'GET' as const,
      path: '/api/remarks' as const,
      input: z.object({
        studentId: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof remarks.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/remarks' as const,
      input: insertRemarkSchema,
      responses: {
        201: z.custom<typeof remarks.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  tests: {
    list: {
      method: 'GET' as const,
      path: '/api/tests' as const,
      responses: {
        200: z.array(z.custom<typeof tests.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/tests' as const,
      input: insertTestSchema,
      responses: {
        201: z.custom<typeof tests.$inferSelect>(),
        400: errorSchemas.validation,
      },
    }
  },
  themes: {
    list: {
      method: 'GET' as const,
      path: '/api/themes' as const,
      input: z.object({
        classId: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof themes.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/themes' as const,
      input: insertThemeSchema,
      responses: {
        201: z.custom<typeof themes.$inferSelect>(),
        400: errorSchemas.validation,
      },
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

EDNEVNIK_EOF_ZXUKFB

mkdir -p server
cat > 'server/db.ts' << 'EDNEVNIK_EOF_6IYE8O'
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });

EDNEVNIK_EOF_6IYE8O

mkdir -p server
cat > 'server/storage.ts' << 'EDNEVNIK_EOF_UT8KEV'
import { db } from "./db";
import {
  classes, students, subjects, grades, absences, remarks, tests, themes,
  type InsertClass, type InsertStudent, type InsertSubject, type InsertGrade, 
  type InsertAbsence, type InsertRemark, type InsertTest, type InsertTheme,
  type Class, type Student, type Subject, type Grade, type Absence, type Remark, type Test, type Theme
} from "@shared/schema";
import { eq, and } from "drizzle-orm";

export interface IStorage {
  // Classes
  getClasses(): Promise<Class[]>;
  createClass(cls: InsertClass): Promise<Class>;

  // Students
  getStudents(classId?: number): Promise<Student[]>;
  getStudent(id: number): Promise<Student | undefined>;
  createStudent(student: InsertStudent): Promise<Student>;
  
  // Subjects
  getSubjects(): Promise<Subject[]>;
  
  // Grades
  getGrades(studentId?: number): Promise<Grade[]>;
  createGrade(grade: InsertGrade): Promise<Grade>;
  deleteGrade(id: number): Promise<void>;
  
  // Absences
  getAbsences(studentId?: number): Promise<Absence[]>;
  createAbsence(absence: InsertAbsence): Promise<Absence>;
  updateAbsence(id: number, updates: Partial<InsertAbsence>): Promise<Absence>;
  
  // Remarks
  getRemarks(studentId?: number): Promise<Remark[]>;
  createRemark(remark: InsertRemark): Promise<Remark>;
  
  // Tests
  getTests(): Promise<Test[]>;
  createTest(test: InsertTest): Promise<Test>;
  
  // Themes
  getThemes(classId?: number): Promise<Theme[]>;
  createTheme(theme: InsertTheme): Promise<Theme>;
}

export class DatabaseStorage implements IStorage {
  async getClasses(): Promise<Class[]> {
    return await db.select().from(classes);
  }

  async createClass(cls: InsertClass): Promise<Class> {
    const [newClass] = await db.insert(classes).values(cls).returning();
    return newClass;
  }

  async getStudents(classId?: number): Promise<Student[]> {
    let query = db.select().from(students);
    if (classId !== undefined) {
      query = query.where(eq(students.classId, classId)) as any;
    }
    return await query;
  }

  async getStudent(id: number): Promise<Student | undefined> {
    const [student] = await db.select().from(students).where(eq(students.id, id));
    return student;
  }

  async createStudent(student: InsertStudent): Promise<Student> {
    const [newStudent] = await db.insert(students).values(student).returning();
    return newStudent;
  }

  async getSubjects(): Promise<Subject[]> {
    return await db.select().from(subjects);
  }

  async getGrades(studentId?: number): Promise<Grade[]> {
    let query = db.select().from(grades);
    if (studentId !== undefined) {
      query = query.where(eq(grades.studentId, studentId)) as any;
    }
    return await query;
  }

  async createGrade(grade: InsertGrade): Promise<Grade> {
    const [newGrade] = await db.insert(grades).values(grade).returning();
    return newGrade;
  }

  async deleteGrade(id: number): Promise<void> {
    await db.delete(grades).where(eq(grades.id, id));
  }

  async getAbsences(studentId?: number): Promise<Absence[]> {
    let query = db.select().from(absences);
    if (studentId !== undefined) {
      query = query.where(eq(absences.studentId, studentId)) as any;
    }
    return await query;
  }

  async createAbsence(absence: InsertAbsence): Promise<Absence> {
    const [newAbsence] = await db.insert(absences).values(absence).returning();
    return newAbsence;
  }

  async updateAbsence(id: number, updates: Partial<InsertAbsence>): Promise<Absence> {
    const [updated] = await db.update(absences)
      .set(updates)
      .where(eq(absences.id, id))
      .returning();
    return updated;
  }

  async getRemarks(studentId?: number): Promise<Remark[]> {
    let query = db.select().from(remarks);
    if (studentId !== undefined) {
      query = query.where(eq(remarks.studentId, studentId)) as any;
    }
    return await query;
  }

  async createRemark(remark: InsertRemark): Promise<Remark> {
    const [newRemark] = await db.insert(remarks).values(remark).returning();
    return newRemark;
  }

  async getTests(): Promise<Test[]> {
    return await db.select().from(tests);
  }

  async createTest(test: InsertTest): Promise<Test> {
    const [newTest] = await db.insert(tests).values(test).returning();
    return newTest;
  }

  async getThemes(classId?: number): Promise<Theme[]> {
    let query = db.select().from(themes);
    if (classId !== undefined) {
      query = query.where(eq(themes.classId, classId)) as any;
    }
    return await query;
  }

  async createTheme(theme: InsertTheme): Promise<Theme> {
    const [newTheme] = await db.insert(themes).values(theme).returning();
    return newTheme;
  }
}

export const storage = new DatabaseStorage();

EDNEVNIK_EOF_UT8KEV

mkdir -p server
cat > 'server/routes.ts' << 'EDNEVNIK_EOF_8YOZND'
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

  return httpServer;
}

EDNEVNIK_EOF_8YOZND

mkdir -p server
cat > 'server/index.ts' << 'EDNEVNIK_EOF_T169SL'
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";

const app = express();
const httpServer = createServer(app);

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  await registerRoutes(httpServer, app);

  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    console.error("Internal Server Error:", err);

    if (res.headersSent) {
      return next(err);
    }

    return res.status(status).json({ message });
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true,
    },
    () => {
      log(`serving on port ${port}`);
    },
  );
})();

EDNEVNIK_EOF_T169SL

mkdir -p server
cat > 'server/static.ts' << 'EDNEVNIK_EOF_F54FCB'
import express, { type Express } from "express";
import fs from "fs";
import path from "path";

export function serveStatic(app: Express) {
  const distPath = path.resolve(__dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  app.use(express.static(distPath));

  // fall through to index.html if the file doesn't exist
  app.use("/{*path}", (_req, res) => {
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}

EDNEVNIK_EOF_F54FCB

mkdir -p server
cat > 'server/vite.ts' << 'EDNEVNIK_EOF_RC815B'
import { type Express } from "express";
import { createServer as createViteServer, createLogger } from "vite";
import { type Server } from "http";
import viteConfig from "../vite.config";
import fs from "fs";
import path from "path";
import { nanoid } from "nanoid";

const viteLogger = createLogger();

export async function setupVite(server: Server, app: Express) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server, path: "/vite-hmr" },
    allowedHosts: true as const,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      },
    },
    server: serverOptions,
    appType: "custom",
  });

  app.use(vite.middlewares);

  app.use("/{*path}", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html",
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`,
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

EDNEVNIK_EOF_RC815B

cat > 'drizzle.config.ts' << 'EDNEVNIK_EOF_30RBX9'
import { defineConfig } from "drizzle-kit";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL, ensure the database is provisioned");
}

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});

EDNEVNIK_EOF_30RBX9

cat > 'vite.config.ts' << 'EDNEVNIK_EOF_OC81P2'
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";

export default defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? [
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer(),
          ),
          await import("@replit/vite-plugin-dev-banner").then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
});

EDNEVNIK_EOF_OC81P2

cat > 'tailwind.config.ts' << 'EDNEVNIK_EOF_IOO0PC'
import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./client/index.html", "./client/src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      borderRadius: {
        lg: ".5625rem", /* 9px */
        md: ".375rem", /* 6px */
        sm: ".1875rem", /* 3px */
      },
      colors: {
        // Flat / base colors (regular buttons)
        background: "hsl(var(--background) / <alpha-value>)",
        foreground: "hsl(var(--foreground) / <alpha-value>)",
        border: "hsl(var(--border) / <alpha-value>)",
        input: "hsl(var(--input) / <alpha-value>)",
        card: {
          DEFAULT: "hsl(var(--card) / <alpha-value>)",
          foreground: "hsl(var(--card-foreground) / <alpha-value>)",
          border: "hsl(var(--card-border) / <alpha-value>)",
        },
        popover: {
          DEFAULT: "hsl(var(--popover) / <alpha-value>)",
          foreground: "hsl(var(--popover-foreground) / <alpha-value>)",
          border: "hsl(var(--popover-border) / <alpha-value>)",
        },
        primary: {
          DEFAULT: "hsl(var(--primary) / <alpha-value>)",
          foreground: "hsl(var(--primary-foreground) / <alpha-value>)",
          border: "var(--primary-border)",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary) / <alpha-value>)",
          foreground: "hsl(var(--secondary-foreground) / <alpha-value>)",
          border: "var(--secondary-border)",
        },
        muted: {
          DEFAULT: "hsl(var(--muted) / <alpha-value>)",
          foreground: "hsl(var(--muted-foreground) / <alpha-value>)",
          border: "var(--muted-border)",
        },
        accent: {
          DEFAULT: "hsl(var(--accent) / <alpha-value>)",
          foreground: "hsl(var(--accent-foreground) / <alpha-value>)",
          border: "var(--accent-border)",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive) / <alpha-value>)",
          foreground: "hsl(var(--destructive-foreground) / <alpha-value>)",
          border: "var(--destructive-border)",
        },
        ring: "hsl(var(--ring) / <alpha-value>)",
        chart: {
          "1": "hsl(var(--chart-1) / <alpha-value>)",
          "2": "hsl(var(--chart-2) / <alpha-value>)",
          "3": "hsl(var(--chart-3) / <alpha-value>)",
          "4": "hsl(var(--chart-4) / <alpha-value>)",
          "5": "hsl(var(--chart-5) / <alpha-value>)",
        },
        sidebar: {
          ring: "hsl(var(--sidebar-ring) / <alpha-value>)",
          DEFAULT: "hsl(var(--sidebar) / <alpha-value>)",
          foreground: "hsl(var(--sidebar-foreground) / <alpha-value>)",
          border: "hsl(var(--sidebar-border) / <alpha-value>)",
        },
        "sidebar-primary": {
          DEFAULT: "hsl(var(--sidebar-primary) / <alpha-value>)",
          foreground: "hsl(var(--sidebar-primary-foreground) / <alpha-value>)",
          border: "var(--sidebar-primary-border)",
        },
        "sidebar-accent": {
          DEFAULT: "hsl(var(--sidebar-accent) / <alpha-value>)",
          foreground: "hsl(var(--sidebar-accent-foreground) / <alpha-value>)",
          border: "var(--sidebar-accent-border)"
        },
        status: {
          online: "rgb(34 197 94)",
          away: "rgb(245 158 11)",
          busy: "rgb(239 68 68)",
          offline: "rgb(156 163 175)",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        serif: ["var(--font-serif)"],
        mono: ["var(--font-mono)"],
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate"), require("@tailwindcss/typography")],
} satisfies Config;

EDNEVNIK_EOF_IOO0PC

cat > 'tsconfig.json' << 'EDNEVNIK_EOF_AHWVVU'
{
  "include": ["client/src/**/*", "shared/**/*", "server/**/*"],
  "exclude": ["node_modules", "build", "dist", "**/*.test.ts"],
  "compilerOptions": {
    "incremental": true,
    "tsBuildInfoFile": "./node_modules/typescript/tsbuildinfo",
    "noEmit": true,
    "module": "ESNext",
    "strict": true,
    "lib": ["esnext", "dom", "dom.iterable"],
    "jsx": "preserve",
    "esModuleInterop": true,
    "skipLibCheck": true,
    "allowImportingTsExtensions": true,
    "moduleResolution": "bundler",
    "baseUrl": ".",
    "types": ["node", "vite/client"],
    "paths": {
      "@/*": ["./client/src/*"],
      "@shared/*": ["./shared/*"]
    }
  }
}

EDNEVNIK_EOF_AHWVVU

cat > 'package.json' << 'EDNEVNIK_EOF_68SYS2'
{
  "name": "rest-express",
  "version": "1.0.0",
  "type": "module",
  "license": "MIT",
  "scripts": {
    "dev": "NODE_ENV=development tsx server/index.ts",
    "build": "tsx script/build.ts",
    "start": "NODE_ENV=production node dist/index.cjs",
    "check": "tsc",
    "db:push": "drizzle-kit push"
  },
  "dependencies": {
    "@hookform/resolvers": "^3.10.0",
    "@jridgewell/trace-mapping": "^0.3.25",
    "@radix-ui/react-accordion": "^1.2.4",
    "@radix-ui/react-alert-dialog": "^1.1.7",
    "@radix-ui/react-aspect-ratio": "^1.1.3",
    "@radix-ui/react-avatar": "^1.1.4",
    "@radix-ui/react-checkbox": "^1.1.5",
    "@radix-ui/react-collapsible": "^1.1.4",
    "@radix-ui/react-context-menu": "^2.2.7",
    "@radix-ui/react-dialog": "^1.1.7",
    "@radix-ui/react-dropdown-menu": "^2.1.7",
    "@radix-ui/react-hover-card": "^1.1.7",
    "@radix-ui/react-label": "^2.1.3",
    "@radix-ui/react-menubar": "^1.1.7",
    "@radix-ui/react-navigation-menu": "^1.2.6",
    "@radix-ui/react-popover": "^1.1.7",
    "@radix-ui/react-progress": "^1.1.3",
    "@radix-ui/react-radio-group": "^1.2.4",
    "@radix-ui/react-scroll-area": "^1.2.4",
    "@radix-ui/react-select": "^2.1.7",
    "@radix-ui/react-separator": "^1.1.3",
    "@radix-ui/react-slider": "^1.2.4",
    "@radix-ui/react-slot": "^1.2.0",
    "@radix-ui/react-switch": "^1.1.4",
    "@radix-ui/react-tabs": "^1.1.4",
    "@radix-ui/react-toast": "^1.2.7",
    "@radix-ui/react-toggle": "^1.1.3",
    "@radix-ui/react-toggle-group": "^1.1.3",
    "@radix-ui/react-tooltip": "^1.2.0",
    "@tanstack/react-query": "^5.90.21",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "cmdk": "^1.1.1",
    "connect-pg-simple": "^10.0.0",
    "date-fns": "^3.6.0",
    "drizzle-orm": "^0.39.3",
    "drizzle-zod": "^0.7.0",
    "embla-carousel-react": "^8.6.0",
    "express": "^5.0.1",
    "express-session": "^1.18.1",
    "framer-motion": "^11.13.1",
    "input-otp": "^1.4.2",
    "lucide-react": "^0.453.0",
    "memorystore": "^1.6.7",
    "next-themes": "^0.4.6",
    "passport": "^0.7.0",
    "passport-local": "^1.0.0",
    "pg": "^8.16.3",
    "react": "^18.3.1",
    "react-day-picker": "^8.10.1",
    "react-dom": "^18.3.1",
    "react-hook-form": "^7.71.2",
    "react-icons": "^5.4.0",
    "react-resizable-panels": "^2.1.7",
    "recharts": "^2.15.2",
    "tailwind-merge": "^2.6.1",
    "tailwindcss-animate": "^1.0.7",
    "tw-animate-css": "^1.2.5",
    "vaul": "^1.1.2",
    "wouter": "^3.9.0",
    "ws": "^8.18.0",
    "zod": "^3.25.76",
    "zod-validation-error": "^3.4.0"
  },
  "devDependencies": {
    "@replit/vite-plugin-cartographer": "^0.4.4",
    "@replit/vite-plugin-dev-banner": "^0.1.1",
    "@replit/vite-plugin-runtime-error-modal": "^0.0.3",
    "@tailwindcss/typography": "^0.5.15",
    "@tailwindcss/vite": "^4.1.18",
    "@types/connect-pg-simple": "^7.0.3",
    "@types/express": "^5.0.0",
    "@types/express-session": "^1.18.0",
    "@types/node": "20.19.27",
    "@types/passport": "^1.0.16",
    "@types/passport-local": "^1.0.38",
    "@types/react": "^18.3.11",
    "@types/react-dom": "^18.3.1",
    "@types/ws": "^8.5.13",
    "@vitejs/plugin-react": "^4.7.0",
    "autoprefixer": "^10.4.20",
    "drizzle-kit": "^0.31.8",
    "esbuild": "^0.25.0",
    "postcss": "^8.4.47",
    "tailwindcss": "^3.4.17",
    "tsx": "^4.20.5",
    "typescript": "5.6.3",
    "vite": "^7.3.0"
  },
  "overrides": {
    "drizzle-kit": {
      "@esbuild-kit/esm-loader": "npm:tsx@^4.20.4"
    }
  },
  "optionalDependencies": {
    "bufferutil": "^4.0.8"
  }
}

EDNEVNIK_EOF_68SYS2

mkdir -p client
cat > 'client/index.html' << 'EDNEVNIK_EOF_9R4UHO'
<!DOCTYPE html>
<html lang="bg">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1" />
    <meta name="theme-color" content="#2563eb" />
    <meta name="description" content="Електронен дневник за математика - НЕИСПУО Система" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="Е-Дневник" />
    <meta name="mobile-web-app-capable" content="yes" />
    <link rel="manifest" href="/manifest.json" />
    <link rel="icon" type="image/png" href="/favicon.png" />
    <link rel="apple-touch-icon" href="/favicon.png" />
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800&display=swap" rel="stylesheet">
    <title>Е-Дневник | НЕИСПУО</title>
    <script>
      if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
          navigator.serviceWorker.register('/sw.js').catch(() => {});
        });
      }
    </script>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>

EDNEVNIK_EOF_9R4UHO

mkdir -p client/public
cat > 'client/public/manifest.json' << 'EDNEVNIK_EOF_DSYATG'
{
  "name": "Е-Дневник НЕИСПУО",
  "short_name": "Е-Дневник",
  "description": "Електронен дневник за математика",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#2563eb",
  "orientation": "portrait-primary",
  "icons": [
    {
      "src": "/favicon.png",
      "sizes": "any",
      "type": "image/png",
      "purpose": "any maskable"
    }
  ]
}

EDNEVNIK_EOF_DSYATG

mkdir -p client/public
cat > 'client/public/sw.js' << 'EDNEVNIK_EOF_WOQ9F5'
const CACHE_NAME = 'e-dnevnik-v1';
const STATIC_ASSETS = ['/', '/src/main.tsx'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/api/')) return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

EDNEVNIK_EOF_WOQ9F5

mkdir -p client/src
cat > 'client/src/index.css' << 'EDNEVNIK_EOF_G3TZ5H'
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Outfit:wght@500;600;700&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --font-sans: 'Inter', sans-serif;
    --font-display: 'Outfit', sans-serif;

    /* Clean, professional blue/white palette for a school diary */
    --background: 210 40% 98%;
    --foreground: 222 47% 11%;

    --card: 0 0% 100%;
    --card-foreground: 222 47% 11%;

    --popover: 0 0% 100%;
    --popover-foreground: 222 47% 11%;

    --primary: 221 83% 53%;
    --primary-foreground: 210 40% 98%;

    --secondary: 210 40% 96.1%;
    --secondary-foreground: 222 47% 11.2%;

    --muted: 210 40% 96.1%;
    --muted-foreground: 215.4 16.3% 46.9%;

    --accent: 210 40% 96.1%;
    --accent-foreground: 222.2 47.4% 11.2%;

    --destructive: 0 84.2% 60.2%;
    --destructive-foreground: 210 40% 98%;

    --border: 214.3 31.8% 91.4%;
    --input: 214.3 31.8% 91.4%;
    --ring: 221 83% 53%;

    --radius: 0.75rem;
  }

  body {
    @apply bg-background text-foreground antialiased;
    font-family: var(--font-sans);
  }

  h1, h2, h3, h4, h5, h6 {
    font-family: var(--font-display);
    @apply font-bold tracking-tight text-slate-900;
  }
}

@layer utilities {
  .glass-panel {
    @apply bg-white/80 backdrop-blur-md border border-white/20 shadow-xl;
  }
  
  .card-hover {
    @apply transition-all duration-300 hover:shadow-lg hover:-translate-y-1 hover:border-primary/30;
  }
}

/* Custom Scrollbar for a cleaner look */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  @apply bg-slate-200 rounded-full;
}
::-webkit-scrollbar-thumb:hover {
  @apply bg-slate-300;
}

EDNEVNIK_EOF_G3TZ5H

mkdir -p client/src
cat > 'client/src/main.tsx' << 'EDNEVNIK_EOF_RHSSVZ'
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);

EDNEVNIK_EOF_RHSSVZ

mkdir -p client/src
cat > 'client/src/App.tsx' << 'EDNEVNIK_EOF_BTDVKR'
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "./components/layout/Layout";

// Import pages
import Dashboard from "./pages/dashboard";
import ClassDetails from "./pages/classes/[id]";
import StudentProfile from "./pages/students/[id]";
import TestsPage from "./pages/tests";

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard}/>
        <Route path="/classes/:id" component={ClassDetails}/>
        <Route path="/students/:id" component={StudentProfile}/>
        <Route path="/tests" component={TestsPage}/>
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

EDNEVNIK_EOF_BTDVKR

mkdir -p client/src/lib
cat > 'client/src/lib/queryClient.ts' << 'EDNEVNIK_EOF_1AM0UV'
import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const res = await fetch(url, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});

EDNEVNIK_EOF_1AM0UV

mkdir -p client/src/lib
cat > 'client/src/lib/utils.ts' << 'EDNEVNIK_EOF_U7FRNC'
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { z } from "zod";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function parseWithLogging<T>(schema: z.ZodType<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod Error] ${label} validation failed:`, result.error.format());
    throw new Error(`Validation failed for ${label}`);
  }
  return result.data;
}

export function formatDate(date: Date | string) {
  if (!date) return "";
  const d = new Date(date);
  return d.toLocaleDateString("bg-BG", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
}

EDNEVNIK_EOF_U7FRNC

mkdir -p client/src/components/ui
cat > 'client/src/components/ui/core.tsx' << 'EDNEVNIK_EOF_FMIYZZ'
import React, { useState } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- BUTTON ---
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive";
  size?: "sm" | "md" | "lg" | "icon";
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", isLoading, children, ...props }, ref) => {
    const baseStyles = "inline-flex items-center justify-center rounded-xl font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]";
    
    const variants = {
      primary: "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm shadow-primary/20",
      secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
      outline: "border-2 border-border bg-transparent hover:bg-slate-50 text-slate-700",
      ghost: "hover:bg-slate-100 text-slate-700 hover:text-slate-900",
      destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm shadow-destructive/20",
    };
    
    const sizes = {
      sm: "h-9 px-4 text-sm",
      md: "h-11 px-6 text-sm",
      lg: "h-14 px-8 text-base",
      icon: "h-11 w-11",
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        disabled={isLoading || props.disabled}
        {...props}
      >
        {isLoading ? (
          <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
        ) : null}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";

// --- INPUT ---
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => {
    return (
      <input
        className={cn(
          "flex h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-transparent transition-all disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[80px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-transparent transition-all disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => {
    return (
      <select
        className={cn(
          "flex h-11 w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent disabled:cursor-not-allowed disabled:opacity-50 appearance-none",
          className
        )}
        ref={ref}
        {...props}
      >
        {children}
      </select>
    );
  }
);
Select.displayName = "Select";

// --- CARD ---
export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden", className)} {...props}>
      {children}
    </div>
  );
}

// --- MODAL / DIALOG ---
interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function Dialog({ isOpen, onClose, title, children }: DialogProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm"
            onClick={onClose}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-lg pointer-events-auto overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <h2 className="text-xl font-bold text-slate-800">{title}</h2>
                <button
                  onClick={onClose}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 overflow-y-auto">
                {children}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

// --- BADGE ---
export function Badge({ className, variant = "default", children }: { className?: string, variant?: "default" | "success" | "warning" | "danger" | "info", children: React.ReactNode }) {
  const variants = {
    default: "bg-slate-100 text-slate-700",
    success: "bg-emerald-100 text-emerald-700",
    warning: "bg-amber-100 text-amber-700",
    danger: "bg-rose-100 text-rose-700",
    info: "bg-blue-100 text-blue-700",
  };
  
  return (
    <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold", variants[variant], className)}>
      {children}
    </span>
  );
}

EDNEVNIK_EOF_FMIYZZ

mkdir -p client/src/components/ui
cat > 'client/src/components/ui/toaster.tsx' << 'EDNEVNIK_EOF_98N813'
import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast key={id} {...props}>
            <div className="grid gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}

EDNEVNIK_EOF_98N813

mkdir -p client/src/components/ui
cat > 'client/src/components/ui/toast.tsx' << 'EDNEVNIK_EOF_0BM7TD'
import * as React from "react"
import * as ToastPrimitives from "@radix-ui/react-toast"
import { cva, type VariantProps } from "class-variance-authority"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

const ToastProvider = ToastPrimitives.Provider

const ToastViewport = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Viewport
    ref={ref}
    className={cn(
      "fixed top-0 z-[100] flex max-h-screen w-full flex-col-reverse p-4 sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col md:max-w-[420px]",
      className
    )}
    {...props}
  />
))
ToastViewport.displayName = ToastPrimitives.Viewport.displayName

const toastVariants = cva(
  "group pointer-events-auto relative flex w-full items-center justify-between space-x-4 overflow-hidden rounded-md border p-6 pr-8 shadow-lg transition-all data-[swipe=cancel]:translate-x-0 data-[swipe=end]:translate-x-[var(--radix-toast-swipe-end-x)] data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[swipe=move]:transition-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[swipe=end]:animate-out data-[state=closed]:fade-out-80 data-[state=closed]:slide-out-to-right-full data-[state=open]:slide-in-from-top-full data-[state=open]:sm:slide-in-from-bottom-full",
  {
    variants: {
      variant: {
        default: "border bg-background text-foreground",
        destructive:
          "destructive group border-destructive bg-destructive text-destructive-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

const Toast = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Root> &
    VariantProps<typeof toastVariants>
>(({ className, variant, ...props }, ref) => {
  return (
    <ToastPrimitives.Root
      ref={ref}
      className={cn(toastVariants({ variant }), className)}
      {...props}
    />
  )
})
Toast.displayName = ToastPrimitives.Root.displayName

const ToastAction = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Action>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Action>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Action
    ref={ref}
    className={cn(
      "inline-flex h-8 shrink-0 items-center justify-center rounded-md border bg-transparent px-3 text-sm font-medium ring-offset-background transition-colors hover:bg-secondary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 group-[.destructive]:border-muted/40 group-[.destructive]:hover:border-destructive/30 group-[.destructive]:hover:bg-destructive group-[.destructive]:hover:text-destructive-foreground group-[.destructive]:focus:ring-destructive",
      className
    )}
    {...props}
  />
))
ToastAction.displayName = ToastPrimitives.Action.displayName

const ToastClose = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Close>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Close>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Close
    ref={ref}
    className={cn(
      "absolute right-2 top-2 rounded-md p-1 text-foreground/50 opacity-0 transition-opacity hover:text-foreground focus:opacity-100 focus:outline-none focus:ring-2 group-hover:opacity-100 group-[.destructive]:text-red-300 group-[.destructive]:hover:text-red-50 group-[.destructive]:focus:ring-red-400 group-[.destructive]:focus:ring-offset-red-600",
      className
    )}
    toast-close=""
    {...props}
  >
    <X className="h-4 w-4" />
  </ToastPrimitives.Close>
))
ToastClose.displayName = ToastPrimitives.Close.displayName

const ToastTitle = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Title>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Title>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Title
    ref={ref}
    className={cn("text-sm font-semibold", className)}
    {...props}
  />
))
ToastTitle.displayName = ToastPrimitives.Title.displayName

const ToastDescription = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Description>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Description>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Description
    ref={ref}
    className={cn("text-sm opacity-90", className)}
    {...props}
  />
))
ToastDescription.displayName = ToastPrimitives.Description.displayName

type ToastProps = React.ComponentPropsWithoutRef<typeof Toast>

type ToastActionElement = React.ReactElement<typeof ToastAction>

export {
  type ToastProps,
  type ToastActionElement,
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastClose,
  ToastAction,
}

EDNEVNIK_EOF_0BM7TD

mkdir -p client/src/components/ui
cat > 'client/src/components/ui/tooltip.tsx' << 'EDNEVNIK_EOF_IU4MZT'
"use client"

import * as React from "react"
import * as TooltipPrimitive from "@radix-ui/react-tooltip"

import { cn } from "@/lib/utils"

const TooltipProvider = TooltipPrimitive.Provider

const Tooltip = TooltipPrimitive.Root

const TooltipTrigger = TooltipPrimitive.Trigger

const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 4, ...props }, ref) => (
  <TooltipPrimitive.Content
    ref={ref}
    sideOffset={sideOffset}
    className={cn(
      "z-50 overflow-hidden rounded-md border bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-md animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-[--radix-tooltip-content-transform-origin]",
      className
    )}
    {...props}
  />
))
TooltipContent.displayName = TooltipPrimitive.Content.displayName

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }

EDNEVNIK_EOF_IU4MZT

mkdir -p client/src/components/layout
cat > 'client/src/components/layout/Layout.tsx' << 'EDNEVNIK_EOF_HXSY6M'
import { useState } from "react";
import { AppSidebar } from "./AppSidebar";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <div className="hidden md:block">
        <AppSidebar />
      </div>

      {/* Mobile hamburger button */}
      <button
        onClick={() => setMobileOpen(true)}
        className="md:hidden fixed top-4 left-4 z-50 w-10 h-10 bg-white border border-slate-200 rounded-xl flex items-center justify-center shadow-md text-slate-700"
        aria-label="Отвори меню"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="md:hidden fixed inset-0 bg-black/50 z-40"
            />
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="md:hidden fixed left-0 top-0 bottom-0 z-50"
            >
              <div className="relative">
                <button
                  onClick={() => setMobileOpen(false)}
                  className="absolute top-4 right-4 z-50 w-8 h-8 flex items-center justify-center text-slate-500 hover:text-slate-900"
                >
                  <X className="w-5 h-5" />
                </button>
                <AppSidebar onLinkClick={() => setMobileOpen(false)} />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto w-full relative">
        <div className="absolute top-0 left-0 right-0 h-64 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none -z-10" />
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="max-w-6xl mx-auto z-10 pt-12 md:pt-0"
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
}

EDNEVNIK_EOF_HXSY6M

mkdir -p client/src/components/layout
cat > 'client/src/components/layout/AppSidebar.tsx' << 'EDNEVNIK_EOF_A8FMOU'
import { Link, useLocation } from "wouter";
import { CalendarCheck, Home, GraduationCap } from "lucide-react";
import { cn } from "@/components/ui/core";

interface AppSidebarProps {
  onLinkClick?: () => void;
}

export function AppSidebar({ onLinkClick }: AppSidebarProps) {
  const [location] = useLocation();

  const links = [
    { href: "/", label: "Дневник (Класове)", icon: Home },
    { href: "/tests", label: "Тестове", icon: CalendarCheck },
  ];

  return (
    <aside className="w-72 bg-white border-r border-slate-200 h-screen sticky top-0 flex flex-col shadow-sm z-10">
      <div className="p-6 flex items-center gap-3 border-b border-slate-100">
        <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
          <GraduationCap className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-bold text-lg text-slate-900 leading-tight">Е-Дневник</h1>
          <p className="text-xs text-slate-500 font-medium">НЕИСПУО Система</p>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {links.map((link) => {
          const isActive = location === link.href || (link.href !== '/' && location.startsWith(link.href));
          return (
            <Link key={link.href} href={link.href} onClick={onLinkClick} className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium text-sm group",
              isActive
                ? "bg-primary text-white shadow-md shadow-primary/25"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            )}>
              <link.icon className={cn("w-5 h-5 transition-transform duration-200 group-hover:scale-110", isActive ? "text-white" : "text-slate-400 group-hover:text-primary")} />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-100 bg-slate-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-blue-400 flex items-center justify-center text-white font-bold shadow-sm">
            У
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Учителски Акаунт</p>
            <p className="text-xs text-slate-500">Система активна</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

EDNEVNIK_EOF_A8FMOU

mkdir -p client/src/hooks
cat > 'client/src/hooks/use-classes.ts' << 'EDNEVNIK_EOF_RM48IP'
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertClass } from "@shared/routes";

export function useClasses() {
  return useQuery({
    queryKey: [api.classes.list.path],
    queryFn: async () => {
      const res = await fetch(api.classes.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Възникна грешка при зареждане на класовете.");
      return api.classes.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateClass() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertClass) => {
      const res = await fetch(api.classes.create.path, {
        method: api.classes.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Грешка при създаване на клас.");
      return api.classes.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.classes.list.path] });
    },
  });
}

EDNEVNIK_EOF_RM48IP

mkdir -p client/src/hooks
cat > 'client/src/hooks/use-students.ts' << 'EDNEVNIK_EOF_C746FS'
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertStudent } from "@shared/routes";

export function useStudents(classId?: number) {
  return useQuery({
    queryKey: [api.students.list.path, classId],
    queryFn: async () => {
      const url = new URL(api.students.list.path, window.location.origin);
      if (classId) url.searchParams.append("classId", classId.toString());
      
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error("Възникна грешка при зареждане на учениците.");
      return api.students.list.responses[200].parse(await res.json());
    },
  });
}

export function useStudent(id: number) {
  return useQuery({
    queryKey: [api.students.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.students.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Грешка при зареждане на ученик.");
      return api.students.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}

export function useCreateStudent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertStudent) => {
      const res = await fetch(api.students.create.path, {
        method: api.students.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Грешка при добавяне на ученик.");
      return api.students.create.responses[201].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.students.list.path] });
    },
  });
}

EDNEVNIK_EOF_C746FS

mkdir -p client/src/hooks
cat > 'client/src/hooks/use-subjects.ts' << 'EDNEVNIK_EOF_V4XRD9'
import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";

export function useSubjects() {
  return useQuery({
    queryKey: [api.subjects.list.path],
    queryFn: async () => {
      const res = await fetch(api.subjects.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Възникна грешка при зареждане на предметите.");
      return api.subjects.list.responses[200].parse(await res.json());
    },
  });
}

EDNEVNIK_EOF_V4XRD9

mkdir -p client/src/hooks
cat > 'client/src/hooks/use-grades.ts' << 'EDNEVNIK_EOF_WRYBNC'
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertGrade } from "@shared/routes";

export function useGrades(studentId?: number) {
  return useQuery({
    queryKey: [api.grades.list.path, studentId],
    queryFn: async () => {
      const url = new URL(api.grades.list.path, window.location.origin);
      if (studentId) url.searchParams.append("studentId", studentId.toString());
      
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error("Грешка при зареждане на оценките.");
      return api.grades.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateGrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertGrade) => {
      const res = await fetch(api.grades.create.path, {
        method: api.grades.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Грешка при добавяне на оценка.");
      return api.grades.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.grades.list.path] });
    },
  });
}

EDNEVNIK_EOF_WRYBNC

mkdir -p client/src/hooks
cat > 'client/src/hooks/use-absences.ts' << 'EDNEVNIK_EOF_1EQQ7X'
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertAbsence } from "@shared/routes";

export function useAbsences(studentId?: number) {
  return useQuery({
    queryKey: [api.absences.list.path, studentId],
    queryFn: async () => {
      const url = new URL(api.absences.list.path, window.location.origin);
      if (studentId) url.searchParams.append("studentId", studentId.toString());
      
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error("Грешка при зареждане на отсъствията.");
      return api.absences.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateAbsence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertAbsence) => {
      const res = await fetch(api.absences.create.path, {
        method: api.absences.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Грешка при добавяне на отсъствие.");
      return api.absences.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.absences.list.path] });
    },
  });
}

export function useUpdateAbsence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & Partial<InsertAbsence>) => {
      const url = buildUrl(api.absences.update.path, { id });
      const res = await fetch(url, {
        method: api.absences.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Грешка при обновяване на отсъствие.");
      return api.absences.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.absences.list.path] });
    },
  });
}

EDNEVNIK_EOF_1EQQ7X

mkdir -p client/src/hooks
cat > 'client/src/hooks/use-remarks.ts' << 'EDNEVNIK_EOF_FOX1GS'
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertRemark } from "@shared/routes";

export function useRemarks(studentId?: number) {
  return useQuery({
    queryKey: [api.remarks.list.path, studentId],
    queryFn: async () => {
      const url = new URL(api.remarks.list.path, window.location.origin);
      if (studentId) url.searchParams.append("studentId", studentId.toString());
      
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error("Грешка при зареждане на забележките.");
      return api.remarks.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateRemark() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertRemark) => {
      const res = await fetch(api.remarks.create.path, {
        method: api.remarks.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Грешка при добавяне на забележка.");
      return api.remarks.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.remarks.list.path] });
    },
  });
}

EDNEVNIK_EOF_FOX1GS

mkdir -p client/src/hooks
cat > 'client/src/hooks/use-themes.ts' << 'EDNEVNIK_EOF_4G6MFV'
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertTheme } from "@shared/routes";

export function useThemes(classId?: number) {
  return useQuery({
    queryKey: [api.themes.list.path, classId],
    queryFn: async () => {
      const url = new URL(api.themes.list.path, window.location.origin);
      if (classId) url.searchParams.append("classId", classId.toString());
      
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error("Грешка при зареждане на темите.");
      return api.themes.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateTheme() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertTheme) => {
      const res = await fetch(api.themes.create.path, {
        method: api.themes.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Грешка при добавяне на тема.");
      return api.themes.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.themes.list.path] });
    },
  });
}

EDNEVNIK_EOF_4G6MFV

mkdir -p client/src/hooks
cat > 'client/src/hooks/use-tests.ts' << 'EDNEVNIK_EOF_WSCOVH'
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertTest } from "@shared/routes";

export function useTests() {
  return useQuery({
    queryKey: [api.tests.list.path],
    queryFn: async () => {
      const res = await fetch(api.tests.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Грешка при зареждане на тестовете.");
      return api.tests.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateTest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertTest) => {
      const res = await fetch(api.tests.create.path, {
        method: api.tests.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Грешка при създаване на тест.");
      return api.tests.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.tests.list.path] });
    },
  });
}

EDNEVNIK_EOF_WSCOVH

mkdir -p client/src/hooks
cat > 'client/src/hooks/use-toast.ts' << 'EDNEVNIK_EOF_VQX8GM'
import * as React from "react"

import type {
  ToastActionElement,
  ToastProps,
} from "@/components/ui/toast"

const TOAST_LIMIT = 1
const TOAST_REMOVE_DELAY = 1000000

type ToasterToast = ToastProps & {
  id: string
  title?: React.ReactNode
  description?: React.ReactNode
  action?: ToastActionElement
}

const actionTypes = {
  ADD_TOAST: "ADD_TOAST",
  UPDATE_TOAST: "UPDATE_TOAST",
  DISMISS_TOAST: "DISMISS_TOAST",
  REMOVE_TOAST: "REMOVE_TOAST",
} as const

let count = 0

function genId() {
  count = (count + 1) % Number.MAX_SAFE_INTEGER
  return count.toString()
}

type ActionType = typeof actionTypes

type Action =
  | {
      type: ActionType["ADD_TOAST"]
      toast: ToasterToast
    }
  | {
      type: ActionType["UPDATE_TOAST"]
      toast: Partial<ToasterToast>
    }
  | {
      type: ActionType["DISMISS_TOAST"]
      toastId?: ToasterToast["id"]
    }
  | {
      type: ActionType["REMOVE_TOAST"]
      toastId?: ToasterToast["id"]
    }

interface State {
  toasts: ToasterToast[]
}

const toastTimeouts = new Map<string, ReturnType<typeof setTimeout>>()

const addToRemoveQueue = (toastId: string) => {
  if (toastTimeouts.has(toastId)) {
    return
  }

  const timeout = setTimeout(() => {
    toastTimeouts.delete(toastId)
    dispatch({
      type: "REMOVE_TOAST",
      toastId: toastId,
    })
  }, TOAST_REMOVE_DELAY)

  toastTimeouts.set(toastId, timeout)
}

export const reducer = (state: State, action: Action): State => {
  switch (action.type) {
    case "ADD_TOAST":
      return {
        ...state,
        toasts: [action.toast, ...state.toasts].slice(0, TOAST_LIMIT),
      }

    case "UPDATE_TOAST":
      return {
        ...state,
        toasts: state.toasts.map((t) =>
          t.id === action.toast.id ? { ...t, ...action.toast } : t
        ),
      }

    case "DISMISS_TOAST": {
      const { toastId } = action

      // ! Side effects ! - This could be extracted into a dismissToast() action,
      // but I'll keep it here for simplicity
      if (toastId) {
        addToRemoveQueue(toastId)
      } else {
        state.toasts.forEach((toast) => {
          addToRemoveQueue(toast.id)
        })
      }

      return {
        ...state,
        toasts: state.toasts.map((t) =>
          t.id === toastId || toastId === undefined
            ? {
                ...t,
                open: false,
              }
            : t
        ),
      }
    }
    case "REMOVE_TOAST":
      if (action.toastId === undefined) {
        return {
          ...state,
          toasts: [],
        }
      }
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.toastId),
      }
  }
}

const listeners: Array<(state: State) => void> = []

let memoryState: State = { toasts: [] }

function dispatch(action: Action) {
  memoryState = reducer(memoryState, action)
  listeners.forEach((listener) => {
    listener(memoryState)
  })
}

type Toast = Omit<ToasterToast, "id">

function toast({ ...props }: Toast) {
  const id = genId()

  const update = (props: ToasterToast) =>
    dispatch({
      type: "UPDATE_TOAST",
      toast: { ...props, id },
    })
  const dismiss = () => dispatch({ type: "DISMISS_TOAST", toastId: id })

  dispatch({
    type: "ADD_TOAST",
    toast: {
      ...props,
      id,
      open: true,
      onOpenChange: (open) => {
        if (!open) dismiss()
      },
    },
  })

  return {
    id: id,
    dismiss,
    update,
  }
}

function useToast() {
  const [state, setState] = React.useState<State>(memoryState)

  React.useEffect(() => {
    listeners.push(setState)
    return () => {
      const index = listeners.indexOf(setState)
      if (index > -1) {
        listeners.splice(index, 1)
      }
    }
  }, [state])

  return {
    ...state,
    toast,
    dismiss: (toastId?: string) => dispatch({ type: "DISMISS_TOAST", toastId }),
  }
}

export { useToast, toast }

EDNEVNIK_EOF_VQX8GM

mkdir -p client/src/hooks
cat > 'client/src/hooks/use-mobile.tsx' << 'EDNEVNIK_EOF_ZYO9NL'
import * as React from "react"

const MOBILE_BREAKPOINT = 768

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    }
    mql.addEventListener("change", onChange)
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return !!isMobile
}

EDNEVNIK_EOF_ZYO9NL

mkdir -p client/src/pages
cat > 'client/src/pages/dashboard.tsx' << 'EDNEVNIK_EOF_BLNUDA'
import { useState } from "react";
import { Link } from "wouter";
import { useClasses, useCreateClass } from "@/hooks/use-classes";
import { Button, Card, Dialog, Input } from "@/components/ui/core";
import { Users, Plus, BookOpen, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Dashboard() {
  const { data: classes, isLoading } = useClasses();
  const createClassMutation = useCreateClass();
  const { toast } = useToast();
  
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newClassName, setNewClassName] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    
    try {
      await createClassMutation.mutateAsync({ name: newClassName });
      setNewClassName("");
      setIsAddOpen(false);
      toast({ title: "Успех", description: "Класът е създаден успешно." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  if (isLoading) return <div className="p-8 text-center text-slate-500 font-medium">Зареждане на класовете...</div>;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Моите класове</h1>
          <p className="text-slate-500 mt-1">Изберете клас, за да прегледате или нанесете оценки, отсъствия и забележки.</p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} className="gap-2 shadow-lg shadow-primary/20 hover:-translate-y-0.5 transition-transform">
          <Plus className="w-4 h-4" /> Създай нов клас
        </Button>
      </div>

      {classes?.length === 0 ? (
        <Card className="p-12 text-center border-dashed border-2 border-slate-200 bg-transparent">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-400">
            <BookOpen className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-700 mb-2">Няма добавени класове</h3>
          <p className="text-slate-500 mb-6">Започнете като създадете първия си клас.</p>
          <Button onClick={() => setIsAddOpen(true)}>Създай клас</Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {classes?.map((cls) => (
            <Link key={cls.id} href={`/classes/${cls.id}`} className="block group">
              <Card className="p-6 h-full card-hover bg-white border border-slate-100 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full -mr-10 -mt-10 transition-transform group-hover:scale-110" />
                <div className="flex items-center justify-between mb-4 relative">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                  <div className="bg-slate-100 text-slate-600 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 group-hover:bg-primary group-hover:text-white transition-colors">
                    Влез <ChevronRight className="w-3 h-3" />
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-slate-800 relative">{cls.name}</h3>
                <p className="text-slate-500 text-sm mt-1">Кликнете за списък с ученици</p>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Dialog isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Създаване на клас">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Име на класа (напр. 10 А)</label>
            <Input 
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              placeholder="Въведете име..."
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" type="button" onClick={() => setIsAddOpen(false)}>Отказ</Button>
            <Button type="submit" isLoading={createClassMutation.isPending}>Запази</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

EDNEVNIK_EOF_BLNUDA

mkdir -p client/src/pages/classes
cat > 'client/src/pages/classes/[id].tsx' << 'EDNEVNIK_EOF_H4V7NP'
import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useStudents, useCreateStudent } from "@/hooks/use-students";
import { useClasses } from "@/hooks/use-classes";
import { useGrades, useCreateGrade } from "@/hooks/use-grades";
import { useThemes, useCreateTheme } from "@/hooks/use-themes";
import { useRemarks, useCreateRemark } from "@/hooks/use-remarks";
import { useAbsences, useCreateAbsence } from "@/hooks/use-absences";
import { Button, Card, Dialog, Input, Badge } from "@/components/ui/core";
import { Plus, ArrowLeft, HeartPulse, Save, Eye, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

async function deleteGrade(gradeId: number) {
  const res = await fetch(`/api/grades/${gradeId}`, { method: "DELETE", credentials: "include" });
  if (!res.ok) throw new Error("Грешка при изтриване");
  return res.json();
}

const GRADE_COLORS = {
  2: { button: "bg-red-500 hover:bg-red-600", text: "text-red-600", bg: "bg-red-50" },
  3: { button: "bg-orange-500 hover:bg-orange-600", text: "text-orange-600", bg: "bg-orange-50" },
  4: { button: "bg-yellow-500 hover:bg-yellow-600", text: "text-yellow-600", bg: "bg-yellow-50" },
  5: { button: "bg-blue-500 hover:bg-blue-600", text: "text-blue-600", bg: "bg-blue-50" },
  6: { button: "bg-green-500 hover:bg-green-600", text: "text-green-600", bg: "bg-green-50" }
};

export default function ClassDetails() {
  const [, params] = useRoute("/classes/:id");
  const classId = params?.id ? parseInt(params.id) : undefined;
  
  const { data: classes } = useClasses();
  const currentClass = classes?.find(c => c.id === classId);
  const { data: students, isLoading: studentsLoading } = useStudents(classId);
  const { data: themes } = useThemes(classId);
  const { data: grades } = useGrades();
  const { data: absences } = useAbsences();
  const { data: remarks } = useRemarks();
  
  const createGradeMutation = useCreateGrade();
  const createThemeMutation = useCreateTheme();
  const createRemarkMutation = useCreateRemark();
  const createAbsenceMutation = useCreateAbsence();
  const createStudentMutation = useCreateStudent();
  const { toast } = useToast();

  // States for adding students
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [selectedGrade, setSelectedGrade] = useState<{id: number, value: number, type: string, comment: string | null} | null>(null);
  const [studentForm, setStudentForm] = useState({ firstName: "", lastName: "", number: "", isSen: false });

  // States for GRADES - multiple entry
  const [gradesInput, setGradesInput] = useState<{[studentId: number]: {value: number, type: string, evaluationType: string, comment: string, date: string}}>({});
  const [gradesDate, setGradesDate] = useState(new Date().toISOString().split('T')[0]);
  const [gradesType, setGradesType] = useState("Текуща");
  const [gradesEvalType, setGradesEvalType] = useState("Контролно");

  // States for THEMES
  const [newTheme, setNewTheme] = useState("");

  // States for REMARKS - multiple entry
  const [remarksInput, setRemarksInput] = useState<{[studentId: number]: string}>({});

  // States for ABSENCES - multiple entry
  const [absencesInput, setAbsencesInput] = useState<{[studentId: number]: {value: string, isExcused: boolean, date: string}}>({});
  const [absencesDate, setAbsencesDate] = useState(new Date().toISOString().split('T')[0]);

  // States for view mode (ПРЕГЛЕД)
  const [viewMode, setViewMode] = useState<"input" | "view">("input");
  const [viewTab, setViewTab] = useState<"grades" | "absences" | "remarks" | "themes">("grades");
  
  // States for input type selection
  const [inputType, setInputType] = useState<"grades" | "absences" | "remarks" | "themes" | null>(null);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classId || !studentForm.firstName || !studentForm.lastName || !studentForm.number) return;
    
    try {
      await createStudentMutation.mutateAsync({
        firstName: studentForm.firstName,
        lastName: studentForm.lastName,
        number: parseInt(studentForm.number),
        classId: classId,
        isSen: studentForm.isSen
      });
      setStudentForm({ firstName: "", lastName: "", number: "", isSen: false });
      setIsAddStudentOpen(false);
      toast({ title: "Успех", description: "Ученикът е добавен успешно." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleSaveAllGrades = async () => {
    const mathSubject = 1;
    let count = 0;

    try {
      for (const studentId in gradesInput) {
        const grade = gradesInput[parseInt(studentId)];
        if (grade.value) {
          await createGradeMutation.mutateAsync({
            studentId: parseInt(studentId),
            subjectId: mathSubject,
            value: grade.value,
            type: grade.type || gradesType,
            evaluationType: grade.evaluationType || gradesEvalType,
            comment: grade.comment || undefined,
            date: new Date(grade.date || gradesDate)
          });
          count++;
        }
      }
      setGradesInput({});
      toast({ title: "Успех", description: `${count} оценка(и) запазена(и).` });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleSaveTheme = async () => {
    if (!classId || !newTheme.trim()) return;
    
    try {
      await createThemeMutation.mutateAsync({ classId, title: newTheme });
      setNewTheme("");
      toast({ title: "Успех", description: "Тема добавена успешно." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleSaveAllRemarks = async () => {
    const mathSubject = 1;
    let count = 0;

    try {
      for (const studentId in remarksInput) {
        const text = remarksInput[parseInt(studentId)];
        if (text?.trim()) {
          await createRemarkMutation.mutateAsync({
            studentId: parseInt(studentId),
            subjectId: mathSubject,
            content: text
          });
          count++;
        }
      }
      setRemarksInput({});
      toast({ title: "Успех", description: `${count} забележка(и) запазена(и).` });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleSaveAllAbsences = async () => {
    const mathSubject = 1;
    let count = 0;

    try {
      for (const studentId in absencesInput) {
        const abs = absencesInput[parseInt(studentId)];
        if (abs.value) {
          await createAbsenceMutation.mutateAsync({
            studentId: parseInt(studentId),
            subjectId: mathSubject,
            value: abs.value,
            isExcused: abs.isExcused,
            date: new Date(abs.date || absencesDate)
          });
          count++;
        }
      }
      setAbsencesInput({});
      toast({ title: "Успех", description: `${count} отсъствие(я) запазена(и).` });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const getStudentGrades = (studentId: number) => grades?.filter(g => g.studentId === studentId) || [];
  const getStudentAbsences = (studentId: number) => absences?.filter(a => a.studentId === studentId) || [];
  const getStudentRemarks = (studentId: number) => remarks?.filter(r => r.studentId === studentId) || [];

  if (!classId) return <div>Невалиден клас</div>;
  if (studentsLoading) return <div className="p-8 text-center text-slate-500">Зареждане...</div>;

  return (
    <div className="space-y-6">
      <Link href="/" className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-primary transition-colors">
        <ArrowLeft className="w-4 h-4 mr-1" /> Назад към всички класове
      </Link>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Клас {currentClass?.name || '...'}</h1>
          <p className="text-slate-500 mt-1">Управление на оценки, теми, отзиви и отсъствия</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button 
            onClick={() => {setViewMode("view"); setInputType(null);}}
            variant={viewMode === "view" ? "default" : "ghost"}
            size="sm"
            className="gap-2"
          >
            <Eye className="w-4 h-4" /> ПРЕГЛЕД
          </Button>
          {viewMode === "input" && !inputType ? (
            <>
              <Button onClick={() => setInputType("grades")} size="sm" className="gap-1">+ ОЦЕНКИ</Button>
              <Button onClick={() => setInputType("absences")} size="sm" variant="outline" className="gap-1">+ ОТСЪСТВИЯ</Button>
              <Button onClick={() => setInputType("remarks")} size="sm" variant="outline" className="gap-1">+ ОТЗИВИ</Button>
              <Button onClick={() => setInputType("themes")} size="sm" variant="outline" className="gap-1">+ ТЕМИ</Button>
              <Button onClick={() => setIsAddStudentOpen(true)} size="sm" className="gap-1 shadow-md"><Plus className="w-3 h-3" /> Ученик</Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => {setViewMode("input"); setInputType(null);}} className="gap-2">← Назад</Button>
              {viewMode === "input" && inputType && (
                <Button onClick={() => setIsAddStudentOpen(true)} size="sm" className="gap-1 shadow-md"><Plus className="w-3 h-3" /> Ученик</Button>
              )}
            </>
          )}
          {viewMode === "view" && (
            <Button 
              onClick={() => {setViewMode("input"); setInputType(null);}}
              size="sm"
              variant="outline"
              className="gap-2"
            >
              <Plus className="w-4 h-4" /> ВЪВЕЖДАНЕ
            </Button>
          )}
        </div>
      </div>

      {/* ==================== VIEW MODE ==================== */}
      {viewMode === "view" && (
        <div className="space-y-6">
          {/* View Tabs */}
          <div className="flex gap-2 p-1 bg-slate-100 rounded-xl w-full max-w-4xl">
            <button
              onClick={() => setViewTab("grades")}
              className={`flex-1 py-2 px-3 rounded-lg font-semibold text-sm transition-all ${viewTab === "grades" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:bg-slate-200"}`}
            >
              Оценки
            </button>
            <button
              onClick={() => setViewTab("absences")}
              className={`flex-1 py-2 px-3 rounded-lg font-semibold text-sm transition-all ${viewTab === "absences" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:bg-slate-200"}`}
            >
              Отсъствия
            </button>
            <button
              onClick={() => setViewTab("remarks")}
              className={`flex-1 py-2 px-3 rounded-lg font-semibold text-sm transition-all ${viewTab === "remarks" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:bg-slate-200"}`}
            >
              Отзиви
            </button>
            <button
              onClick={() => setViewTab("themes")}
              className={`flex-1 py-2 px-3 rounded-lg font-semibold text-sm transition-all ${viewTab === "themes" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:bg-slate-200"}`}
            >
              Теми
            </button>
          </div>

          {/* GRADES VIEW */}
          {viewTab === "grades" && (
            <Card className="overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-100">
                <h2 className="font-bold text-slate-900">Дневник на оценките</h2>
              </div>
              <div className="p-6">
                {students?.length === 0 ? (
                  <p className="text-center text-slate-500">Няма ученици.</p>
                ) : (
                  <div className="space-y-4">
                    {students?.sort((a, b) => a.number - b.number).map((student) => {
                      const studentGrades = getStudentGrades(student.id);
                      return (
                        <div key={student.id} className="border border-slate-200 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                              {student.firstName[0]}{student.lastName[0]}
                            </div>
                            <p className="font-semibold text-slate-900">{student.firstName} {student.lastName} (№{student.number})</p>
                          </div>
                          {studentGrades.length === 0 ? (
                            <p className="text-xs text-slate-500">Няма оценки</p>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {studentGrades.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()).map((g) => (
                                <div 
                                  key={g.id} 
                                  onClick={() => setSelectedGrade(g)}
                                  className={`px-3 py-2 rounded-lg text-sm font-bold text-white flex flex-col group cursor-pointer hover:shadow-lg transition-all min-w-[60px] ${GRADE_COLORS[g.value as keyof typeof GRADE_COLORS]?.button}`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-base">{g.value}</span>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        deleteGrade(g.id).then(() => {
                                          queryClient.invalidateQueries({ queryKey: ["/api/grades"] });
                                          toast({ title: "Успех", description: "Оценката е изтрита." });
                                        }).catch((err: any) => {
                                          toast({ title: "Грешка", description: err.message, variant: "destructive" });
                                        });
                                      }}
                                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                  <span className="text-[10px] font-normal opacity-90">{g.type}</span>
                                  <span className="text-[10px] font-normal opacity-80">{g.date ? new Date(g.date).toLocaleDateString('bg-BG', {day:'2-digit', month:'2-digit', year:'2-digit'}) : ''}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* ABSENCES VIEW */}
          {viewTab === "absences" && (
            <Card className="overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-100">
                <h2 className="font-bold text-slate-900">Регистър отсъствия</h2>
              </div>
              <div className="p-6">
                {students?.length === 0 ? (
                  <p className="text-center text-slate-500">Няма ученици.</p>
                ) : (
                  <div className="space-y-4">
                    {students?.sort((a, b) => a.number - b.number).map((student) => {
                      const studentAbsences = getStudentAbsences(student.id);
                      return (
                        <div key={student.id} className="border border-slate-200 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                              {student.firstName[0]}{student.lastName[0]}
                            </div>
                            <p className="font-semibold text-slate-900">{student.firstName} {student.lastName} (№{student.number})</p>
                          </div>
                          {studentAbsences.length === 0 ? (
                            <p className="text-xs text-slate-500">Няма отсъствия</p>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {studentAbsences.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()).map((a) => (
                                <div key={a.id} className={`flex flex-col px-3 py-2 rounded-lg border text-xs min-w-[70px] ${a.isExcused ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
                                  <span className="font-bold text-sm">{a.value} {a.isExcused ? "✓" : "✗"}</span>
                                  <span className="text-[10px] opacity-70">{a.isExcused ? "Извинено" : "Неизвинено"}</span>
                                  <span className="text-[10px] opacity-70">{a.date ? new Date(a.date).toLocaleDateString('bg-BG', {day:'2-digit', month:'2-digit', year:'2-digit'}) : ''}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* REMARKS VIEW */}
          {viewTab === "remarks" && (
            <Card className="overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-100">
                <h2 className="font-bold text-slate-900">Отзиви и забележки</h2>
              </div>
              <div className="p-6">
                {students?.length === 0 ? (
                  <p className="text-center text-slate-500">Няма ученици.</p>
                ) : (
                  <div className="space-y-4">
                    {students?.sort((a, b) => a.number - b.number).map((student) => {
                      const studentRemarks = getStudentRemarks(student.id);
                      return (
                        <div key={student.id} className="border border-slate-200 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                              {student.firstName[0]}{student.lastName[0]}
                            </div>
                            <p className="font-semibold text-slate-900">{student.firstName} {student.lastName} (№{student.number})</p>
                          </div>
                          {studentRemarks.length === 0 ? (
                            <p className="text-xs text-slate-500">Няма забележки</p>
                          ) : (
                            <div className="space-y-2">
                              {studentRemarks.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()).map((r) => (
                                <div key={r.id} className="bg-amber-50 border border-amber-200 p-3 rounded-lg">
                                  <p className="text-sm text-slate-700 italic">"{r.content}"</p>
                                  <p className="text-[11px] text-slate-400 mt-1">{r.date ? new Date(r.date).toLocaleDateString('bg-BG', {day:'2-digit', month:'long', year:'numeric'}) : ''}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* THEMES VIEW */}
          {viewTab === "themes" && (
            <Card className="overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-100">
                <h2 className="font-bold text-slate-900">Теми по математика</h2>
              </div>
              <div className="p-6">
                {themes?.length === 0 ? (
                  <p className="text-center text-slate-500">Няма теми.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {themes?.map((theme) => (
                      <div key={theme.id} className="p-4 border border-slate-200 rounded-lg bg-blue-50 border-blue-200">
                        <p className="font-semibold text-slate-900">{theme.title}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ==================== INPUT MODE ==================== */}
      {viewMode === "input" && !inputType && (
        <Card className="p-12 text-center">
          <p className="text-slate-600 text-lg">Изберете тип данни за въвеждане</p>
        </Card>
      )}

      {/* ==================== GRADES INPUT ==================== */}
      {inputType === "grades" && (
      <Card className="overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-slate-900">Оценки</h2>
            <p className="text-sm text-slate-500">Нанесяне на оценки по математика</p>
          </div>
          {Object.keys(gradesInput).length > 0 && (
            <Button 
              onClick={handleSaveAllGrades}
              isLoading={createGradeMutation.isPending}
              size="sm"
              className="gap-1"
            >
              <Save className="w-4 h-4" /> ЗАПАЗИ ({Object.keys(gradesInput).length})
            </Button>
          )}
        </div>
        
        <div className="p-6">
          <div className="mb-4 p-4 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Дата</label>
              <input
                type="date"
                value={gradesDate}
                onChange={(e) => setGradesDate(e.target.value)}
                className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Тип</label>
              <select
                value={gradesType}
                onChange={(e) => setGradesType(e.target.value)}
                className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
              >
                <option>Текуща</option>
                <option>Срочна</option>
                <option>Годишна</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Вид</label>
              <select
                value={gradesEvalType}
                onChange={(e) => setGradesEvalType(e.target.value)}
                className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
              >
                <option>Контролно</option>
                <option>Устно</option>
                <option>Домашно</option>
                <option>Проект</option>
                <option>Тест</option>
              </select>
            </div>
          </div>

          {students?.length === 0 ? (
            <p className="text-center text-slate-500">Няма ученици. Добавете ученик първо.</p>
          ) : (
            <>
              {/* BULK GRADE BUTTONS */}
              <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-xs font-semibold text-amber-800 mb-2">Дай на ВСИЧКИ ученици:</p>
                <div className="flex flex-wrap gap-2">
                  {[2, 3, 4, 5, 6].map((grade) => (
                    <button
                      key={grade}
                      onClick={() => {
                        const newInput: typeof gradesInput = {};
                        students?.forEach((s) => {
                          newInput[s.id] = { value: grade, type: gradesType, evaluationType: gradesEvalType, comment: gradesInput[s.id]?.comment || "", date: gradesDate };
                        });
                        setGradesInput(newInput);
                      }}
                      className={`w-10 h-10 rounded-lg text-sm font-bold text-white shadow-sm transition-all hover:scale-105 ${GRADE_COLORS[grade as keyof typeof GRADE_COLORS].button}`}
                    >
                      {grade}
                    </button>
                  ))}
                  <button
                    onClick={() => setGradesInput({})}
                    className="px-3 h-10 rounded-lg text-sm font-medium bg-slate-200 text-slate-600 hover:bg-slate-300 transition-all"
                  >
                    ✕ Изчисти
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {students?.sort((a, b) => a.number - b.number).map((student) => {
                  const studentGrades = getStudentGrades(student.id);
                  return (
                    <div key={student.id} className={`p-3 border rounded-lg transition-all ${gradesInput[student.id]?.value ? 'bg-blue-50 border-blue-300' : 'border-slate-200 hover:bg-slate-50'}`}>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <div className="w-8 h-8 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                            {student.firstName[0]}{student.lastName[0]}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1 flex-wrap">
                              <p className="font-semibold text-sm text-slate-900">{student.firstName} {student.lastName}</p>
                              {student.isSen && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-full">
                                  <HeartPulse className="w-2.5 h-2.5" /> СОП
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500">Оценки: {studentGrades.length}</p>
                          </div>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          {[2, 3, 4, 5, 6].map((grade) => (
                            <button
                              key={grade}
                              onClick={() => setGradesInput({...gradesInput, [student.id]: {value: grade, type: gradesType, evaluationType: gradesEvalType, comment: gradesInput[student.id]?.comment || "", date: gradesDate}})}
                              className={`w-9 h-9 rounded text-xs font-bold text-white transition-all ${GRADE_COLORS[grade as keyof typeof GRADE_COLORS].button} ${gradesInput[student.id]?.value === grade ? 'ring-2 ring-offset-1 ring-blue-500 scale-110' : ''}`}
                            >
                              {grade}
                            </button>
                          ))}
                          {gradesInput[student.id]?.value && (
                            <button
                              onClick={() => {
                                const next = {...gradesInput};
                                delete next[student.id];
                                setGradesInput(next);
                              }}
                              className="w-9 h-9 rounded text-xs font-bold bg-slate-200 text-slate-500 hover:bg-slate-300 transition-all"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>
                      
                      {gradesInput[student.id]?.value && (
                        <div className="mt-2 pt-2 border-t border-slate-200">
                          <textarea
                            value={gradesInput[student.id]?.comment || ""}
                            onChange={(e) => setGradesInput({...gradesInput, [student.id]: {...gradesInput[student.id], comment: e.target.value}})}
                            placeholder="Коментар..."
                            className="w-full px-2 py-1 border border-slate-200 rounded text-xs resize-none h-12"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </Card>
      )}

      {/* ==================== THEMES INPUT ==================== */}
      {inputType === "themes" && (
        <Card className="overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-slate-900">Теми по математика</h2>
            <p className="text-sm text-slate-500">Преглед и добавяне на теми</p>
          </div>
          {newTheme && (
            <Button 
              onClick={handleSaveTheme}
              isLoading={createThemeMutation.isPending}
              size="sm"
              className="gap-1"
            >
              <Save className="w-4 h-4" /> ЗАПАЗИ
            </Button>
          )}
        </div>
        
        <div className="p-6">
          <div className="space-y-3">
            <Input
              value={newTheme}
              onChange={(e) => setNewTheme(e.target.value)}
              placeholder="Напр. Събиране и изваждане до 100"
            />
            
            {themes?.length === 0 ? (
              <p className="text-center text-slate-500 py-4">Няма добавени теми.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {themes?.map((theme) => (
                  <div key={theme.id} className="p-3 border border-slate-200 rounded-lg bg-white">
                    <p className="font-semibold text-slate-900 text-sm">{theme.title}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        </Card>
      )}

      {/* ==================== REMARKS INPUT ==================== */}
      {inputType === "remarks" && (
        <Card className="overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-slate-900">Отзиви / Забележки</h2>
            <p className="text-sm text-slate-500">Добавяне на забележки</p>
          </div>
          {Object.keys(remarksInput).length > 0 && (
            <Button 
              onClick={handleSaveAllRemarks}
              isLoading={createRemarkMutation.isPending}
              size="sm"
              className="gap-1"
            >
              <Save className="w-4 h-4" /> ЗАПАЗИ ({Object.keys(remarksInput).length})
            </Button>
          )}
        </div>
        
        <div className="p-6">
          {students?.length === 0 ? (
            <p className="text-center text-slate-500">Няма ученици.</p>
          ) : (
            <div className="space-y-2">
              {students?.sort((a, b) => a.number - b.number).map((student) => {
                const studentRemarks = getStudentRemarks(student.id);
                return (
                  <div key={student.id} className={`p-3 border rounded-lg transition-all ${remarksInput[student.id] ? 'bg-purple-50 border-purple-300' : 'border-slate-200'}`}>
                    <button
                      onClick={() => setRemarksInput({...remarksInput, [student.id]: remarksInput[student.id] || ""})}
                      className="w-full text-left flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2 flex-1">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                          {student.firstName[0]}{student.lastName[0]}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-sm text-slate-900">{student.firstName} {student.lastName}</p>
                          <p className="text-xs text-slate-500">Забележки: {studentRemarks.length}</p>
                        </div>
                      </div>
                      <div className="text-lg text-slate-400">{remarksInput[student.id] ? '▼' : '▶'}</div>
                    </button>
                    
                    {remarksInput[student.id] !== undefined && (
                      <div className="mt-2 pt-2 border-t border-slate-200">
                        <textarea
                          value={remarksInput[student.id] || ""}
                          onChange={(e) => setRemarksInput({...remarksInput, [student.id]: e.target.value})}
                          placeholder="Напишете забележка..."
                          className="w-full px-2 py-1 border border-slate-200 rounded text-xs resize-none h-16"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        </Card>
      )}

      {/* ==================== ABSENCES INPUT ==================== */}
      {inputType === "absences" && (
        <Card className="overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-slate-900">Отсъствия</h2>
            <p className="text-sm text-slate-500">Отчитане на отсъствия</p>
          </div>
          {Object.keys(absencesInput).length > 0 && (
            <Button 
              onClick={handleSaveAllAbsences}
              isLoading={createAbsenceMutation.isPending}
              size="sm"
              className="gap-1"
            >
              <Save className="w-4 h-4" /> ЗАПАЗИ ({Object.keys(absencesInput).length})
            </Button>
          )}
        </div>
        
        <div className="p-6">
          <div className="mb-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
            <label className="text-xs font-semibold text-slate-700">Дата</label>
            <input
              type="date"
              value={absencesDate}
              onChange={(e) => setAbsencesDate(e.target.value)}
              className="w-full px-2 py-1 border border-slate-200 rounded text-sm mt-1"
            />
          </div>

          {students?.length === 0 ? (
            <p className="text-center text-slate-500">Няма ученици.</p>
          ) : (
            <div className="space-y-2">
              {students?.sort((a, b) => a.number - b.number).map((student) => {
                const studentAbsences = getStudentAbsences(student.id);
                return (
                  <div key={student.id} className={`p-3 border rounded-lg transition-all ${absencesInput[student.id]?.value ? 'bg-orange-50 border-orange-300' : 'border-slate-200 hover:bg-slate-50'}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 flex-1">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                          {student.firstName[0]}{student.lastName[0]}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-sm text-slate-900">{student.firstName} {student.lastName}</p>
                          <p className="text-xs text-slate-500">Отсъствия: {studentAbsences.length}</p>
                        </div>
                      </div>
                      <select
                        value={absencesInput[student.id]?.value || ""}
                        onChange={(e) => setAbsencesInput({...absencesInput, [student.id]: {...absencesInput[student.id] || {value: "", isExcused: false, date: absencesDate}, value: e.target.value}})}
                        className="px-2 py-1 border border-slate-200 rounded text-xs"
                      >
                        <option value="">Няма</option>
                        <option value="1">Цяло (1)</option>
                        <option value="1/2">Половина (1/2)</option>
                        <option value="1/3">Трета (1/3)</option>
                      </select>
                    </div>

                    {absencesInput[student.id]?.value && (
                      <div className="mt-2 pt-2 border-t border-slate-200 flex items-center gap-2">
                        <label className="flex items-center gap-2 flex-1 text-xs">
                          <input 
                            type="checkbox"
                            checked={absencesInput[student.id]?.isExcused || false}
                            onChange={(e) => setAbsencesInput({...absencesInput, [student.id]: {...absencesInput[student.id], isExcused: e.target.checked}})}
                            className="w-3 h-3 rounded accent-primary"
                          />
                          <span>Извинено</span>
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        </Card>
      )}

      {/* Grade Details Dialog */}
      <Dialog 
        isOpen={selectedGrade !== null} 
        onClose={() => setSelectedGrade(null)} 
        title="Детали на оценката"
      >
        {selectedGrade && (
          <div className="space-y-4">
            <div className={`p-4 rounded-lg ${GRADE_COLORS[selectedGrade.value as keyof typeof GRADE_COLORS]?.bg}`}>
              <div className={`text-3xl font-bold ${GRADE_COLORS[selectedGrade.value as keyof typeof GRADE_COLORS]?.text}`}>
                {selectedGrade.value}
              </div>
              <p className="text-sm text-slate-600 mt-2">Тип: {selectedGrade.type}</p>
            </div>
            {selectedGrade.comment && (
              <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
                <p className="text-xs font-semibold text-slate-600 mb-1">КОМЕНТАР:</p>
                <p className="text-slate-900">{selectedGrade.comment}</p>
              </div>
            )}
            {!selectedGrade.comment && (
              <p className="text-center text-slate-500 text-sm">Няма коментар</p>
            )}
          </div>
        )}
      </Dialog>

      {/* Add Student Dialog */}
      <Dialog isOpen={isAddStudentOpen} onClose={() => setIsAddStudentOpen(false)} title="Добавяне на ученик">
        <form onSubmit={handleAddStudent} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Име</label>
              <Input 
                required
                value={studentForm.firstName}
                onChange={(e) => setStudentForm({...studentForm, firstName: e.target.value})}
                placeholder="Иван"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Фамилия</label>
              <Input 
                required
                value={studentForm.lastName}
                onChange={(e) => setStudentForm({...studentForm, lastName: e.target.value})}
                placeholder="Иванов"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Номер в клас</label>
            <Input 
              required
              type="number"
              min="1"
              value={studentForm.number}
              onChange={(e) => setStudentForm({...studentForm, number: e.target.value})}
              placeholder="12"
            />
          </div>
          
          <div className="pt-2 pb-2">
            <label className="flex items-center gap-3 p-4 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
              <input 
                type="checkbox" 
                className="w-5 h-5 rounded text-primary accent-primary"
                checked={studentForm.isSen}
                onChange={(e) => setStudentForm({...studentForm, isSen: e.target.checked})}
              />
              <div>
                <p className="font-semibold text-slate-800">СОП</p>
                <p className="text-xs text-slate-500">Специални образователни потребности</p>
              </div>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" type="button" onClick={() => setIsAddStudentOpen(false)}>Отказ</Button>
            <Button type="submit" isLoading={createStudentMutation.isPending}>Добави</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

EDNEVNIK_EOF_H4V7NP

mkdir -p client/src/pages/students
cat > 'client/src/pages/students/[id].tsx' << 'EDNEVNIK_EOF_I5TYNP'
import { useState } from "react";
import { useRoute, Link } from "wouter";
import { format } from "date-fns";
import { bg } from "date-fns/locale";
import { useStudent } from "@/hooks/use-students";
import { useGrades, useCreateGrade } from "@/hooks/use-grades";
import { useAbsences, useCreateAbsence } from "@/hooks/use-absences";
import { useRemarks, useCreateRemark } from "@/hooks/use-remarks";
import { useSubjects } from "@/hooks/use-subjects";
import { Button, Card, Dialog, Input, Select, Textarea, Badge, cn } from "@/components/ui/core";
import { ArrowLeft, User, GraduationCap, Clock, AlertTriangle, HeartPulse, Plus, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function GradeBadge({ value }: { value: number }) {
  let colorClass = "bg-slate-100 text-slate-700";
  if (value === 6) colorClass = "bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-sm";
  else if (value === 5) colorClass = "bg-blue-100 text-blue-800 border border-blue-200 shadow-sm";
  else if (value === 4) colorClass = "bg-yellow-100 text-yellow-800 border border-yellow-200 shadow-sm";
  else if (value === 3) colorClass = "bg-orange-100 text-orange-800 border border-orange-200 shadow-sm";
  else if (value === 2) colorClass = "bg-rose-100 text-rose-800 border border-rose-200 shadow-sm";

  return (
    <span className={cn("w-10 h-10 flex items-center justify-center rounded-xl font-bold text-lg", colorClass)}>
      {value}
    </span>
  );
}

export default function StudentProfile() {
  const [, params] = useRoute("/students/:id");
  const studentId = params?.id ? parseInt(params.id) : undefined;
  const { toast } = useToast();

  const { data: student, isLoading: isStudentLoading } = useStudent(studentId as number);
  const { data: subjects } = useSubjects();
  
  const { data: grades } = useGrades(studentId);
  const { data: absences } = useAbsences(studentId);
  const { data: remarks } = useRemarks(studentId);

  const createGrade = useCreateGrade();
  const createAbsence = useCreateAbsence();
  const createRemark = useCreateRemark();

  const [activeTab, setActiveTab] = useState<"grades" | "absences" | "remarks">("grades");
  
  // Dialog states
  const [isGradeOpen, setIsGradeOpen] = useState(false);
  const [isAbsenceOpen, setIsAbsenceOpen] = useState(false);
  const [isRemarkOpen, setIsRemarkOpen] = useState(false);

  // Default to today for inputs
  const todayStr = new Date().toISOString().split('T')[0];

  if (!studentId) return <div>Невалиден ученик</div>;
  if (isStudentLoading) return <div className="p-8 text-center">Зареждане на профил...</div>;
  if (!student) return <div>Ученикът не е намерен</div>;

  const handleAddGrade = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      await createGrade.mutateAsync({
        studentId,
        subjectId: parseInt(fd.get("subjectId") as string),
        value: parseInt(fd.get("value") as string),
        type: fd.get("type") as string,
        evaluationType: fd.get("evaluationType") as string,
        comment: (fd.get("comment") as string) || null,
        date: new Date(fd.get("date") as string),
      });
      setIsGradeOpen(false);
      toast({ title: "Успех", description: "Оценката е нанесена." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleAddAbsence = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      await createAbsence.mutateAsync({
        studentId,
        subjectId: parseInt(fd.get("subjectId") as string),
        value: fd.get("value") as string,
        date: new Date(fd.get("date") as string),
      });
      setIsAbsenceOpen(false);
      toast({ title: "Успех", description: "Отсъствието е въведено." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  const handleAddRemark = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      await createRemark.mutateAsync({
        studentId,
        subjectId: parseInt(fd.get("subjectId") as string),
        content: fd.get("content") as string,
        date: new Date(fd.get("date") as string),
      });
      setIsRemarkOpen(false);
      toast({ title: "Успех", description: "Забележката е запазена." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <Link href={`/classes/${student.classId}`} className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-primary transition-colors">
        <ArrowLeft className="w-4 h-4 mr-1" /> Назад към класа
      </Link>

      {/* Student Header Card */}
      <div className="relative bg-white rounded-3xl border border-slate-100 shadow-lg overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-blue-600 to-primary"></div>
        <div className="px-8 pb-8 pt-0 flex flex-col md:flex-row gap-6 items-start md:items-end -mt-12 relative z-10">
          <div className="w-24 h-24 rounded-2xl bg-white p-2 shadow-xl border border-slate-100 flex-shrink-0">
            <div className="w-full h-full bg-slate-100 rounded-xl flex items-center justify-center text-3xl font-bold text-slate-400">
              {student.firstName[0]}{student.lastName[0]}
            </div>
          </div>
          <div className="flex-1 pb-2">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-3xl font-bold text-slate-900">{student.firstName} {student.lastName}</h1>
              {student.isSen && (
                <Badge variant="info" className="bg-purple-100 text-purple-700 py-1 px-3 text-sm flex items-center gap-1 shadow-sm">
                  <HeartPulse className="w-4 h-4" /> СОП
                </Badge>
              )}
            </div>
            <p className="text-slate-500 font-medium text-lg flex items-center gap-2">
              <User className="w-5 h-5" /> Номер {student.number}
            </p>
          </div>
        </div>
      </div>

      {/* TABS */}
      <div className="flex gap-2 p-1 bg-slate-100 rounded-xl w-full max-w-2xl">
        <button
          onClick={() => setActiveTab("grades")}
          className={cn("flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold text-sm transition-all", activeTab === "grades" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:bg-slate-200")}
        >
          <GraduationCap className="w-5 h-5" /> Оценки
        </button>
        <button
          onClick={() => setActiveTab("absences")}
          className={cn("flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold text-sm transition-all", activeTab === "absences" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:bg-slate-200")}
        >
          <Clock className="w-5 h-5" /> Отсъствия
        </button>
        <button
          onClick={() => setActiveTab("remarks")}
          className={cn("flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold text-sm transition-all", activeTab === "remarks" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:bg-slate-200")}
        >
          <AlertTriangle className="w-5 h-5" /> Забележки
        </button>
      </div>

      {/* CONTENT AREA */}
      <Card className="min-h-[400px]">
        {/* GRADES TAB */}
        {activeTab === "grades" && (
          <div>
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-800">Дневник с оценки</h3>
              <Button onClick={() => setIsGradeOpen(true)} className="gap-2 shadow-sm">
                <Plus className="w-4 h-4" /> Въведи оценка
              </Button>
            </div>
            <div className="p-6">
              {grades?.length === 0 ? (
                <div className="text-center text-slate-500 py-12">Няма въведени оценки.</div>
              ) : (
                <div className="space-y-4">
                  {grades?.sort((a,b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()).map(grade => {
                    const subject = subjects?.find(s => s.id === grade.subjectId);
                    return (
                      <div key={grade.id} className="flex gap-6 p-5 rounded-2xl border border-slate-100 bg-white hover:border-slate-200 hover:shadow-md transition-all group">
                        <GradeBadge value={grade.value} />
                        <div className="flex-1">
                          <div className="flex justify-between items-start mb-1">
                            <h4 className="font-bold text-slate-900 text-lg">{subject?.name}</h4>
                            <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-2 py-1 rounded-md">
                              {grade.date ? format(new Date(grade.date), "dd MMM yyyy", { locale: bg }) : ""}
                            </span>
                          </div>
                          <div className="flex gap-2 mb-3">
                            <Badge variant="default" className="text-[10px] uppercase tracking-wider">{grade.type}</Badge>
                            <Badge variant="default" className="bg-blue-50 text-blue-700 text-[10px] uppercase tracking-wider">{grade.evaluationType}</Badge>
                          </div>
                          {grade.comment && (
                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex gap-2 items-start mt-2">
                              <MessageSquare className="w-4 h-4 text-slate-400 mt-0.5" />
                              <p className="text-sm text-slate-600 italic">"{grade.comment}"</p>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABSENCES TAB */}
        {activeTab === "absences" && (
          <div>
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-800">Регистър отсъствия</h3>
              <Button onClick={() => setIsAbsenceOpen(true)} className="gap-2 shadow-sm">
                <Plus className="w-4 h-4" /> Въведи отсъствие
              </Button>
            </div>
            <div className="p-6">
              {absences?.length === 0 ? (
                <div className="text-center text-slate-500 py-12">Няма въведени отсъствия.</div>
              ) : (
                <div className="overflow-x-auto border border-slate-100 rounded-xl">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="p-4 text-xs font-bold text-slate-500 uppercase">Дата</th>
                        <th className="p-4 text-xs font-bold text-slate-500 uppercase">Предмет</th>
                        <th className="p-4 text-xs font-bold text-slate-500 uppercase">Стойност</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {absences?.sort((a,b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()).map(abs => (
                        <tr key={abs.id}>
                          <td className="p-4 text-sm font-medium text-slate-700">
                             {abs.date ? format(new Date(abs.date), "dd.MM.yyyy") : ""}
                          </td>
                          <td className="p-4 text-sm font-semibold text-slate-900">
                            {subjects?.find(s => s.id === abs.subjectId)?.name}
                          </td>
                          <td className="p-4">
                            <Badge variant="danger" className="font-bold px-3 py-1">
                              {abs.value}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* REMARKS TAB */}
        {activeTab === "remarks" && (
          <div>
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-800">Забележки и отзиви</h3>
              <Button onClick={() => setIsRemarkOpen(true)} className="gap-2 shadow-sm">
                <Plus className="w-4 h-4" /> Въведи забележка
              </Button>
            </div>
            <div className="p-6 space-y-4">
              {remarks?.length === 0 ? (
                <div className="text-center text-slate-500 py-12">Няма въведени забележки.</div>
              ) : (
                remarks?.sort((a,b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()).map(remark => (
                  <div key={remark.id} className="p-5 rounded-xl border border-rose-100 bg-rose-50/30 flex gap-4">
                     <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-500 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-5 h-5" />
                     </div>
                     <div>
                       <div className="flex gap-2 items-center mb-2">
                         <span className="font-bold text-slate-900">{subjects?.find(s => s.id === remark.subjectId)?.name}</span>
                         <span className="text-xs text-slate-400">•</span>
                         <span className="text-xs font-medium text-slate-500">{remark.date ? format(new Date(remark.date), "dd.MM.yyyy") : ""}</span>
                       </div>
                       <p className="text-slate-700 leading-relaxed">{remark.content}</p>
                     </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Card>

      {/* DIALOGS */}
      
      {/* Add Grade Form */}
      <Dialog isOpen={isGradeOpen} onClose={() => setIsGradeOpen(false)} title="Нанасяне на оценка">
        <form onSubmit={handleAddGrade} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <label className="text-sm font-semibold text-slate-700">Дата на оценката</label>
              <Input required type="date" name="date" defaultValue={todayStr} />
            </div>
            <div className="space-y-2 col-span-2">
              <label className="text-sm font-semibold text-slate-700">Предмет</label>
              <Select required name="subjectId">
                <option value="">Изберете предмет...</option>
                {subjects?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Оценка</label>
              <Input required type="number" min="2" max="6" name="value" placeholder="Напр. 5" className="text-lg font-bold" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Тип</label>
              <Select required name="type" defaultValue="Текуща">
                <option value="Текуща">Текуща</option>
                <option value="Срочна">Срочна</option>
                <option value="Годишна">Годишна</option>
              </Select>
            </div>
            <div className="space-y-2 col-span-2">
              <label className="text-sm font-semibold text-slate-700">Вид на изпитването</label>
              <Select required name="evaluationType">
                <option value="Устно изпитване">Устно изпитване</option>
                <option value="Контролно">Контролно</option>
                <option value="Домашно">Домашно</option>
                <option value="Проект">Проект</option>
                <option value="Тест">Тест</option>
                <option value="Практическа задача">Практическа задача</option>
              </Select>
            </div>
            <div className="space-y-2 col-span-2">
              <label className="text-sm font-semibold text-slate-700">Коментар към оценката <span className="text-slate-400 font-normal">(по избор)</span></label>
              <Textarea name="comment" placeholder="Напр. Отлично представяне на презентацията..." />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" type="button" onClick={() => setIsGradeOpen(false)}>Отказ</Button>
            <Button type="submit" isLoading={createGrade.isPending}>Въведи оценка</Button>
          </div>
        </form>
      </Dialog>

      {/* Add Absence Form */}
      <Dialog isOpen={isAbsenceOpen} onClose={() => setIsAbsenceOpen(false)} title="Нанасяне на отсъствие">
        <form onSubmit={handleAddAbsence} className="space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Дата</label>
            <Input required type="date" name="date" defaultValue={todayStr} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Предмет</label>
            <Select required name="subjectId">
              <option value="">Изберете предмет...</option>
              {subjects?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Стойност</label>
            <Select required name="value" defaultValue="1">
              <option value="1">Цяло (1)</option>
              <option value="1/3">Закъснение (1/3)</option>
              <option value="1/2">Половина (1/2)</option>
            </Select>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" type="button" onClick={() => setIsAbsenceOpen(false)}>Отказ</Button>
            <Button type="submit" isLoading={createAbsence.isPending}>Въведи отсъствие</Button>
          </div>
        </form>
      </Dialog>

      {/* Add Remark Form */}
      <Dialog isOpen={isRemarkOpen} onClose={() => setIsRemarkOpen(false)} title="Въвеждане на забележка">
        <form onSubmit={handleAddRemark} className="space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Дата</label>
            <Input required type="date" name="date" defaultValue={todayStr} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Предмет</label>
            <Select required name="subjectId">
              <option value="">Изберете предмет...</option>
              {subjects?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Текст на забележката</label>
            <Textarea required name="content" placeholder="Опишете ситуацията..." className="min-h-[120px]" />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" type="button" onClick={() => setIsRemarkOpen(false)}>Отказ</Button>
            <Button type="submit" isLoading={createRemark.isPending}>Запази забележка</Button>
          </div>
        </form>
      </Dialog>

    </div>
  );
}

EDNEVNIK_EOF_I5TYNP

mkdir -p client/src/pages
cat > 'client/src/pages/tests.tsx' << 'EDNEVNIK_EOF_VQUZKL'
import { useState } from "react";
import { format } from "date-fns";
import { bg } from "date-fns/locale";
import { useTests, useCreateTest } from "@/hooks/use-tests";
import { useSubjects } from "@/hooks/use-subjects";
import { Button, Card, Dialog, Input, Select, Badge } from "@/components/ui/core";
import { CalendarCheck, Plus, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function TestsPage() {
  const { data: tests, isLoading } = useTests();
  const { data: subjects } = useSubjects();
  const createTestMutation = useCreateTest();
  const { toast } = useToast();

  const [isOpen, setIsOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      await createTestMutation.mutateAsync({
        title: fd.get("title") as string,
        subjectId: parseInt(fd.get("subjectId") as string),
        date: new Date(fd.get("date") as string),
      });
      setIsOpen(false);
      toast({ title: "Успех", description: "Тестът е планиран." });
    } catch (err: any) {
      toast({ title: "Грешка", description: err.message, variant: "destructive" });
    }
  };

  if (isLoading) return <div className="p-8 text-center text-slate-500">Зареждане на тестове...</div>;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">График на тестовете</h1>
          <p className="text-slate-500 mt-1">Планирани контролни и класни работи.</p>
        </div>
        <Button onClick={() => setIsOpen(true)} className="gap-2 shadow-md">
          <Plus className="w-4 h-4" /> Планирай тест
        </Button>
      </div>

      <Card className="overflow-hidden">
        {tests?.length === 0 ? (
          <div className="p-16 text-center">
            <CalendarCheck className="w-16 h-16 text-slate-200 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-700">Няма планирани тестове</h3>
            <p className="text-slate-500 mt-1">Всички предстоящи тестове ще се показват тук.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {tests?.sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map((test) => {
              const subject = subjects?.find(s => s.id === test.subjectId);
              const testDate = new Date(test.date);
              const isPast = testDate < new Date(new Date().setHours(0,0,0,0));
              
              return (
                <div key={test.id} className={`p-6 flex items-center gap-6 transition-colors hover:bg-slate-50 ${isPast ? 'opacity-60 grayscale' : ''}`}>
                  <div className="bg-primary/5 border border-primary/10 rounded-2xl w-20 h-20 flex flex-col items-center justify-center flex-shrink-0 shadow-sm">
                    <span className="text-primary font-bold text-sm uppercase">{format(testDate, "MMM", { locale: bg })}</span>
                    <span className="text-primary font-black text-2xl">{format(testDate, "dd")}</span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="text-xl font-bold text-slate-900">{test.title}</h3>
                      {isPast ? (
                        <Badge variant="default" className="bg-slate-200 text-slate-600">Минал</Badge>
                      ) : (
                        <Badge variant="info" className="bg-blue-100 text-blue-700">Предстоящ</Badge>
                      )}
                    </div>
                    <p className="text-slate-600 font-medium flex items-center gap-2">
                      <BookOpen className="w-4 h-4" /> {subject?.name}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Dialog isOpen={isOpen} onClose={() => setIsOpen(false)} title="Планиране на нов тест">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Тема / Заглавие</label>
            <Input required name="title" placeholder="напр. Входно ниво" />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Предмет</label>
            <Select required name="subjectId">
              <option value="">Изберете...</option>
              {subjects?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Дата</label>
            <Input required type="date" name="date" />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" type="button" onClick={() => setIsOpen(false)}>Отказ</Button>
            <Button type="submit" isLoading={createTestMutation.isPending}>Планирай</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

// Dummy BookOpen since it was missing in imports up there, injecting quickly for tests page
import { BookOpen } from "lucide-react";

EDNEVNIK_EOF_VQUZKL

mkdir -p client/src/pages
cat > 'client/src/pages/not-found.tsx' << 'EDNEVNIK_EOF_RN9CQ7'
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2">
            <AlertCircle className="h-8 w-8 text-red-500" />
            <h1 className="text-2xl font-bold text-gray-900">404 Page Not Found</h1>
          </div>

          <p className="mt-4 text-sm text-gray-600">
            Did you forget to add the page to the router?
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

EDNEVNIK_EOF_RN9CQ7

mkdir -p script
cat > 'script/build.ts' << 'EDNEVNIK_EOF_FOBYK3'
import { build as esbuild } from "esbuild";
import { build as viteBuild } from "vite";
import { rm, readFile } from "fs/promises";

// server deps to bundle to reduce openat(2) syscalls
// which helps cold start times
const allowlist = [
  "@google/generative-ai",
  "axios",
  "connect-pg-simple",
  "cors",
  "date-fns",
  "drizzle-orm",
  "drizzle-zod",
  "express",
  "express-rate-limit",
  "express-session",
  "jsonwebtoken",
  "memorystore",
  "multer",
  "nanoid",
  "nodemailer",
  "openai",
  "passport",
  "passport-local",
  "pg",
  "stripe",
  "uuid",
  "ws",
  "xlsx",
  "zod",
  "zod-validation-error",
];

async function buildAll() {
  await rm("dist", { recursive: true, force: true });

  console.log("building client...");
  await viteBuild();

  console.log("building server...");
  const pkg = JSON.parse(await readFile("package.json", "utf-8"));
  const allDeps = [
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ];
  const externals = allDeps.filter((dep) => !allowlist.includes(dep));

  await esbuild({
    entryPoints: ["server/index.ts"],
    platform: "node",
    bundle: true,
    format: "cjs",
    outfile: "dist/index.cjs",
    define: {
      "process.env.NODE_ENV": '"production"',
    },
    minify: true,
    external: externals,
    logLevel: "info",
  });
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});

EDNEVNIK_EOF_FOBYK3


  echo ""
  echo "Всички файлове са създадени!"
  echo ""
  echo "Следващи стъпки:"
  echo "  1. npm install"
  echo "  2. npm run db:push"  
  echo "  3. npm run dev"
  