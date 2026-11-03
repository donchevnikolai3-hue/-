import { db } from "./db";
import {
  classes, students, subjects, grades, absences, remarks, tests, themes, schedule,
  type InsertClass, type InsertStudent, type InsertSubject, type InsertGrade, 
  type InsertAbsence, type InsertRemark, type InsertTest, type InsertTheme, type InsertSchedule,
  type Class, type Student, type Subject, type Grade, type Absence, type Remark, type Test, type Theme, type Schedule
} from "@shared/schema";
import { eq, and, desc, inArray, isNotNull, isNull } from "drizzle-orm";

export type GradeCreateResult = {
  grade: Grade;
  addedToSupport: boolean;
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
  reconcileLegacySupportStudents(): Promise<void>;
  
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
      const linkedCopies = studentIds.length > 0
        ? await tx.select({ id: students.id })
          .from(students)
          .where(inArray(students.supportOriginalStudentId, studentIds))
        : [];
      const allStudentIds = [...studentIds, ...linkedCopies.map((student) => student.id)];

      if (allStudentIds.length > 0) {
        await tx.delete(grades).where(inArray(grades.studentId, allStudentIds));
        await tx.delete(absences).where(inArray(absences.studentId, allStudentIds));
        await tx.delete(remarks).where(inArray(remarks.studentId, allStudentIds));
        await tx.delete(students).where(inArray(students.id, allStudentIds));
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
    return await db.transaction(async (tx) => {
      const [current] = await tx.select().from(students).where(eq(students.id, id));
      if (!current) throw new Error("Ученикът не е намерен.");

      const sourceId = current.supportOriginalStudentId ?? current.id;
      const sourceUpdates = { ...updates };
      if (sourceId !== current.id) {
        delete sourceUpdates.classId;
      }
      const [source] = await tx.update(students)
        .set(sourceUpdates)
        .where(eq(students.id, sourceId))
        .returning();
      if (!source) throw new Error("Основният запис на ученика не е намерен.");

      if (sourceId === current.id) {
        const nameUpdates: Partial<InsertStudent> = {};
        if (updates.firstName !== undefined) nameUpdates.firstName = source.firstName;
        if (updates.lastName !== undefined) nameUpdates.lastName = source.lastName;
        if (Object.keys(nameUpdates).length > 0) {
          await tx.update(students)
            .set(nameUpdates)
            .where(eq(students.supportOriginalStudentId, sourceId));
        }
        return source;
      }

      const [updatedCopy] = await tx.update(students)
        .set({ firstName: source.firstName, lastName: source.lastName })
        .where(eq(students.id, current.id))
        .returning();
      await tx.update(students)
        .set({ firstName: source.firstName, lastName: source.lastName })
        .where(eq(students.supportOriginalStudentId, sourceId));
      return updatedCopy;
    });
  }

  async reconcileLegacySupportStudents(): Promise<void> {
    await db.transaction(async (tx) => {
      const [supportClass] = await tx.select().from(classes).where(eq(classes.isSupport, true));
      if (!supportClass) return;

      const legacySupportStudents = await tx.select().from(students).where(and(
        eq(students.classId, supportClass.id),
        isNotNull(students.supportOriginalClassName),
        isNull(students.supportOriginalStudentId),
      ));

      for (const legacy of legacySupportStudents) {
        const [originalClass] = await tx.select().from(classes)
          .where(eq(classes.name, legacy.supportOriginalClassName!));
        if (!originalClass) continue;

        const [existingSource] = await tx.select().from(students).where(and(
          eq(students.classId, originalClass.id),
          eq(students.firstName, legacy.firstName),
          eq(students.lastName, legacy.lastName),
          eq(students.number, legacy.number),
        ));
        const [source] = existingSource
          ? [existingSource]
          : await tx.insert(students).values({
            firstName: legacy.firstName,
            lastName: legacy.lastName,
            number: legacy.number,
            classId: originalClass.id,
            isSen: legacy.isSen,
          }).returning();

        if (source.id !== legacy.id) {
          await tx.update(grades).set({ studentId: source.id }).where(eq(grades.studentId, legacy.id));
          await tx.update(absences).set({ studentId: source.id }).where(eq(absences.studentId, legacy.id));
          await tx.update(remarks).set({ studentId: source.id }).where(eq(remarks.studentId, legacy.id));
        }
        await tx.update(students)
          .set({ supportOriginalStudentId: source.id })
          .where(eq(students.id, legacy.id));
      }
    });
  }

  async getSubjects(): Promise<Subject[]> {
    return await db.select().from(subjects);
  }

  private async canonicalStudentId(studentId: number): Promise<number> {
    const [requested] = await db.select().from(students).where(eq(students.id, studentId));
    if (!requested?.supportOriginalStudentId) return studentId;
    const [source] = await db.select({ id: students.id })
      .from(students)
      .where(eq(students.id, requested.supportOriginalStudentId));
    return source?.id ?? studentId;
  }

  private async withSupportAliases<T extends { studentId: number }>(
    records: T[],
    requestedStudentId?: number,
  ): Promise<T[]> {
    if (requestedStudentId !== undefined) {
      const [requested] = await db.select().from(students).where(eq(students.id, requestedStudentId));
      if (requested?.supportOriginalStudentId) {
        return records.map((record) => ({ ...record, studentId: requestedStudentId }));
      }
      return records;
    }

    const supportCopies = await db.select({
      id: students.id,
      supportOriginalStudentId: students.supportOriginalStudentId,
    }).from(students).where(isNotNull(students.supportOriginalStudentId));
    const aliases = supportCopies.flatMap((copy) => records
      .filter((record) => record.studentId === copy.supportOriginalStudentId)
      .map((record) => ({ ...record, studentId: copy.id })));
    return [...records, ...aliases];
  }

  async getGrades(studentId?: number, subjectId?: number): Promise<Grade[]> {
    let query = db.select().from(grades);
    const conditions = [];
    if (studentId !== undefined) {
      conditions.push(eq(grades.studentId, await this.canonicalStudentId(studentId)));
    }
    if (subjectId !== undefined) conditions.push(eq(grades.subjectId, subjectId));
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    return await this.withSupportAliases(await query, studentId);
  }

  async createGrade(grade: InsertGrade): Promise<GradeCreateResult> {
    return await db.transaction(async (tx) => {
      const [requestedStudent] = await tx.select().from(students)
        .where(eq(students.id, grade.studentId));
      const [linkedSource] = requestedStudent?.supportOriginalStudentId
        ? await tx.select().from(students)
          .where(eq(students.id, requestedStudent.supportOriginalStudentId))
        : [];
      const student = linkedSource ?? requestedStudent;
      const studentId = student?.id ?? grade.studentId;
      const [newGrade] = await tx.insert(grades)
        .values({ ...grade, studentId })
        .returning();
      if (!student) return { grade: newGrade, addedToSupport: false };

      const [supportClass] = await tx.select().from(classes)
        .where(eq(classes.isSupport, true));
      if (!supportClass || student.classId === supportClass.id) {
        return { grade: newGrade, addedToSupport: false };
      }

      const [existingCopy] = await tx.select({ id: students.id })
        .from(students)
        .where(and(
          eq(students.classId, supportClass.id),
          eq(students.supportOriginalStudentId, student.id),
        ));
      if (existingCopy) return { grade: newGrade, addedToSupport: false };

      const latestGrades = await tx.select({ value: grades.value })
        .from(grades)
        .where(and(
          eq(grades.studentId, student.id),
          eq(grades.subjectId, grade.subjectId),
        ))
        .orderBy(desc(grades.date), desc(grades.id))
        .limit(3);

      if (latestGrades.length === 3 && latestGrades.every((item) => item.value === 2)) {
        const [originalClass] = await tx.select().from(classes)
          .where(eq(classes.id, student.classId));
        await tx.insert(students).values({
          firstName: student.firstName,
          lastName: student.lastName,
          number: student.number,
          classId: supportClass.id,
          isSen: student.isSen,
          supportOriginalClassName: originalClass?.name ?? "Неизвестен клас",
          supportSince: new Date(),
          supportOriginalStudentId: student.id,
        });
        return {
          grade: newGrade,
          addedToSupport: true,
          originalClassName: originalClass?.name ?? "Неизвестен клас",
        };
      }

      return { grade: newGrade, addedToSupport: false };
    });
  }

  async deleteGrade(id: number): Promise<void> {
    await db.delete(grades).where(eq(grades.id, id));
  }

  async getAbsences(studentId?: number, subjectId?: number): Promise<Absence[]> {
    let query = db.select().from(absences);
    const conditions = [];
    if (studentId !== undefined) {
      conditions.push(eq(absences.studentId, await this.canonicalStudentId(studentId)));
    }
    if (subjectId !== undefined) conditions.push(eq(absences.subjectId, subjectId));
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    return await this.withSupportAliases(await query, studentId);
  }

  async createAbsence(absence: InsertAbsence): Promise<Absence> {
    const studentId = await this.canonicalStudentId(absence.studentId);
    const [newAbsence] = await db.insert(absences).values({ ...absence, studentId }).returning();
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
    if (studentId !== undefined) {
      conditions.push(eq(remarks.studentId, await this.canonicalStudentId(studentId)));
    }
    if (subjectId !== undefined) conditions.push(eq(remarks.subjectId, subjectId));
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    return await this.withSupportAliases(await query, studentId);
  }

  async createRemark(remark: InsertRemark): Promise<Remark> {
    const studentId = await this.canonicalStudentId(remark.studentId);
    const [newRemark] = await db.insert(remarks).values({ ...remark, studentId }).returning();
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
