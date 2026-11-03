import { db } from "./db";
import {
  classes, students, subjects, grades, absences, remarks, tests, themes, schedule,
  type InsertClass, type InsertStudent, type InsertSubject, type InsertGrade, 
  type InsertAbsence, type InsertRemark, type InsertTest, type InsertTheme, type InsertSchedule,
  type Class, type Student, type Subject, type Grade, type Absence, type Remark, type Test, type Theme, type Schedule
} from "@shared/schema";
import { eq, and, desc, inArray } from "drizzle-orm";

export type GradeCreateResult = {
  grade: Grade;
  movedToSupport: boolean;
  originalClassName?: string;
};

export interface IStorage {
  // Classes
  getClasses(): Promise<Class[]>;
  createClass(cls: InsertClass): Promise<Class>;
  promoteClass(id: number): Promise<Class>;
  deleteClass(id: number): Promise<void>;

  // Students
  getStudents(classId?: number): Promise<Student[]>;
  getStudent(id: number): Promise<Student | undefined>;
  createStudent(student: InsertStudent): Promise<Student>;
  updateStudent(id: number, updates: Partial<InsertStudent>): Promise<Student>;
  
  // Subjects
  getSubjects(): Promise<Subject[]>;
  
  // Grades
  getGrades(studentId?: number, subjectId?: number): Promise<Grade[]>;
  createGrade(grade: InsertGrade): Promise<GradeCreateResult>;
  deleteGrade(id: number): Promise<void>;
  
  // Absences
  getAbsences(studentId?: number, subjectId?: number): Promise<Absence[]>;
  createAbsence(absence: InsertAbsence): Promise<Absence>;
  updateAbsence(id: number, updates: Partial<InsertAbsence>): Promise<Absence>;
  
  // Remarks
  getRemarks(studentId?: number, subjectId?: number): Promise<Remark[]>;
  createRemark(remark: InsertRemark): Promise<Remark>;
  deleteRemark(id: number): Promise<void>;
  
  // Absences (delete)
  deleteAbsence(id: number): Promise<void>;
  
  // Tests
  getTests(): Promise<Test[]>;
  createTest(test: InsertTest): Promise<Test>;
  
  // Themes
  getThemes(classId?: number, subjectId?: number): Promise<Theme[]>;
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

  async promoteClass(id: number): Promise<Class> {
    const current = await db.select().from(classes).where(eq(classes.id, id));
    const cls = current[0];
    if (!cls) throw new Error("Класът не е намерен.");
    if (cls.isSupport || cls.name === "Клас подкрепа") {
      throw new Error("Клас подкрепа не може да бъде повишен.");
    }
    const match = /^(\d+)(.*)$/.exec(cls.name.trim());
    if (!match) throw new Error("Името на класа трябва да започва с номер.");
    const nextName = `${Number(match[1]) + 1}${match[2]}`;
    const [nameConflict] = await db.select({ id: classes.id })
      .from(classes)
      .where(eq(classes.name, nextName));
    if (nameConflict && nameConflict.id !== id) {
      throw new Error(`Вече има клас с име „${nextName}“.`);
    }
    const [updated] = await db.update(classes)
      .set({ name: nextName })
      .where(eq(classes.id, id))
      .returning();
    return updated;
  }

  async deleteClass(id: number): Promise<void> {
    await db.transaction(async (tx) => {
      const [cls] = await tx.select().from(classes).where(eq(classes.id, id));
      if (!cls) throw new Error("Класът не е намерен.");
      if (cls.isSupport || cls.name === "Клас подкрепа") {
        throw new Error("Задължителният „Клас подкрепа“ не може да бъде изтрит.");
      }

      const classStudents = await tx.select({ id: students.id })
        .from(students)
        .where(eq(students.classId, id));
      const studentIds = classStudents.map((student) => student.id);

      if (studentIds.length > 0) {
        await tx.delete(grades).where(inArray(grades.studentId, studentIds));
        await tx.delete(absences).where(inArray(absences.studentId, studentIds));
        await tx.delete(remarks).where(inArray(remarks.studentId, studentIds));
        await tx.delete(students).where(inArray(students.id, studentIds));
      }

      await tx.delete(themes).where(eq(themes.classId, id));
      await tx.delete(schedule).where(eq(schedule.classId, id));
      await tx.delete(classes).where(eq(classes.id, id));
    });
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

  async updateStudent(id: number, updates: Partial<InsertStudent>): Promise<Student> {
    const [updated] = await db.update(students)
      .set(updates)
      .where(eq(students.id, id))
      .returning();
    if (!updated) throw new Error("Ученикът не е намерен.");
    return updated;
  }

  async getSubjects(): Promise<Subject[]> {
    return await db.select().from(subjects);
  }

  async getGrades(studentId?: number, subjectId?: number): Promise<Grade[]> {
    let query = db.select().from(grades);
    const conditions = [];
    if (studentId !== undefined) conditions.push(eq(grades.studentId, studentId));
    if (subjectId !== undefined) conditions.push(eq(grades.subjectId, subjectId));
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    return await query;
  }

  async createGrade(grade: InsertGrade): Promise<GradeCreateResult> {
    return await db.transaction(async (tx) => {
      const [newGrade] = await tx.insert(grades).values(grade).returning();
      const [student] = await tx.select().from(students).where(eq(students.id, grade.studentId));
      if (!student) return { grade: newGrade, movedToSupport: false };

      const [supportClass] = await tx.select().from(classes)
        .where(eq(classes.isSupport, true));
      if (!supportClass || student.classId === supportClass.id) {
        return { grade: newGrade, movedToSupport: false };
      }

      const latestGrades = await tx.select({ value: grades.value })
        .from(grades)
        .where(and(
          eq(grades.studentId, grade.studentId),
          eq(grades.subjectId, grade.subjectId),
        ))
        .orderBy(desc(grades.date), desc(grades.id))
        .limit(3);

      if (latestGrades.length === 3 && latestGrades.every((item) => item.value === 2)) {
        const [originalClass] = await tx.select().from(classes)
          .where(eq(classes.id, student.classId));
        await tx.update(students)
          .set({
            classId: supportClass.id,
            supportOriginalClassName: originalClass?.name ?? "Неизвестен клас",
            supportSince: new Date(),
          })
          .where(eq(students.id, student.id));
        return {
          grade: newGrade,
          movedToSupport: true,
          originalClassName: originalClass?.name ?? "Неизвестен клас",
        };
      }

      return { grade: newGrade, movedToSupport: false };
    });
  }

  async deleteGrade(id: number): Promise<void> {
    await db.delete(grades).where(eq(grades.id, id));
  }

  async getAbsences(studentId?: number, subjectId?: number): Promise<Absence[]> {
    let query = db.select().from(absences);
    const conditions = [];
    if (studentId !== undefined) conditions.push(eq(absences.studentId, studentId));
    if (subjectId !== undefined) conditions.push(eq(absences.subjectId, subjectId));
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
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

  async getRemarks(studentId?: number, subjectId?: number): Promise<Remark[]> {
    let query = db.select().from(remarks);
    const conditions = [];
    if (studentId !== undefined) conditions.push(eq(remarks.studentId, studentId));
    if (subjectId !== undefined) conditions.push(eq(remarks.subjectId, subjectId));
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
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

  async getThemes(classId?: number, subjectId?: number): Promise<Theme[]> {
    let query = db.select().from(themes);
    const conditions = [];
    if (classId !== undefined) conditions.push(eq(themes.classId, classId));
    if (subjectId !== undefined) conditions.push(eq(themes.subjectId, subjectId));
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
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
