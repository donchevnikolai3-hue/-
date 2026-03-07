import { db } from "./db";
import {
  students, subjects, grades, absences, remarks, tests,
  type InsertStudent, type InsertSubject, type InsertGrade, 
  type InsertAbsence, type InsertRemark, type InsertTest,
  type Student, type Subject, type Grade, type Absence, type Remark, type Test
} from "@shared/schema";
import { eq, and } from "drizzle-orm";

export interface IStorage {
  // Students
  getStudents(): Promise<Student[]>;
  getStudent(id: number): Promise<Student | undefined>;
  
  // Subjects
  getSubjects(): Promise<Subject[]>;
  
  // Grades
  getGrades(studentId?: number): Promise<Grade[]>;
  createGrade(grade: InsertGrade): Promise<Grade>;
  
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
}

export class DatabaseStorage implements IStorage {
  async getStudents(): Promise<Student[]> {
    return await db.select().from(students);
  }

  async getStudent(id: number): Promise<Student | undefined> {
    const [student] = await db.select().from(students).where(eq(students.id, id));
    return student;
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
}

export const storage = new DatabaseStorage();
