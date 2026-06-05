import { db } from "./db";
import {
  classes, students, subjects, grades, absences, remarks, tests, themes, schedule,
  type InsertClass, type InsertStudent, type InsertSubject, type InsertGrade, 
  type InsertAbsence, type InsertRemark, type InsertTest, type InsertTheme, type InsertSchedule,
  type Class, type Student, type Subject, type Grade, type Absence, type Remark, type Test, type Theme, type Schedule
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
  deleteRemark(id: number): Promise<void>;
  
  // Absences (delete)
  deleteAbsence(id: number): Promise<void>;
  
  // Tests
  getTests(): Promise<Test[]>;
  createTest(test: InsertTest): Promise<Test>;
  
  // Themes
  getThemes(classId?: number): Promise<Theme[]>;
  createTheme(theme: InsertTheme): Promise<Theme>;
  deleteTheme(id: number): Promise<void>;

  // Schedule
  getSchedule(): Promise<Schedule[]>;
  upsertScheduleEntry(entry: InsertSchedule): Promise<Schedule>;
  deleteScheduleEntry(id: number): Promise<void>;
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

  async deleteRemark(id: number): Promise<void> {
    await db.delete(remarks).where(eq(remarks.id, id));
  }

  async deleteAbsence(id: number): Promise<void> {
    await db.delete(absences).where(eq(absences.id, id));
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

  async deleteTheme(id: number): Promise<void> {
    await db.delete(themes).where(eq(themes.id, id));
  }

  async getSchedule(): Promise<Schedule[]> {
    return await db.select().from(schedule);
  }

  async upsertScheduleEntry(entry: InsertSchedule): Promise<Schedule> {
    const existing = await db.select().from(schedule)
      .where(and(eq(schedule.dayOfWeek, entry.dayOfWeek), eq(schedule.periodNumber, entry.periodNumber)));
    if (existing.length > 0) {
      const [updated] = await db.update(schedule)
        .set({ classId: entry.classId, timeFrom: entry.timeFrom, timeTo: entry.timeTo })
        .where(eq(schedule.id, existing[0].id))
        .returning();
      return updated;
    }
    const [created] = await db.insert(schedule).values(entry).returning();
    return created;
  }

  async deleteScheduleEntry(id: number): Promise<void> {
    await db.delete(schedule).where(eq(schedule.id, id));
  }
}

export const storage = new DatabaseStorage();
