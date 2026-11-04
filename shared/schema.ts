import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const classes = pgTable("classes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  isSupport: boolean("is_support").notNull().default(false),
});

export const students = pgTable("students", {
  id: serial("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  number: integer("number").notNull(),
  classId: integer("class_id").notNull(),
  isSen: boolean("is_sen").default(false),
  supportOriginalClassName: text("support_original_class_name"),
  supportSince: timestamp("support_since"),
  supportOriginalStudentId: integer("support_original_student_id"),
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
  kind: text("kind").notNull().default("remark"), // remark | praise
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
  subjectId: integer("subject_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  date: timestamp("date").defaultNow(),
});

export const dataRepairs = pgTable("data_repairs", {
  key: text("key").primaryKey(),
  details: text("details").notNull(),
  completedAt: timestamp("completed_at").notNull().defaultNow(),
});

export const schedule = pgTable("schedule", {
  id: serial("id").primaryKey(),
  classId: integer("class_id").notNull(),
  dayOfWeek: integer("day_of_week").notNull(), // 1=Пон, 5=Пет
  periodNumber: integer("period_number").notNull(), // 1-8
  timeFrom: text("time_from").notNull(),
  timeTo: text("time_to").notNull(),
});

export const insertClassSchema = createInsertSchema(classes).omit({ id: true, isSupport: true });
export const insertStudentSchema = createInsertSchema(students).omit({
  id: true,
  supportOriginalClassName: true,
  supportSince: true,
  supportOriginalStudentId: true,
});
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
export const insertScheduleSchema = createInsertSchema(schedule).omit({ id: true });

export type Class = typeof classes.$inferSelect;
export type Student = typeof students.$inferSelect;
export type Subject = typeof subjects.$inferSelect;
export type Grade = typeof grades.$inferSelect;
export type Absence = typeof absences.$inferSelect;
export type Remark = typeof remarks.$inferSelect;
export type Test = typeof tests.$inferSelect;
export type Theme = typeof themes.$inferSelect;
export type Schedule = typeof schedule.$inferSelect;

export type InsertClass = z.infer<typeof insertClassSchema>;
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type InsertSubject = z.infer<typeof insertSubjectSchema>;
export type InsertGrade = z.infer<typeof insertGradeSchema>;
export type InsertAbsence = z.infer<typeof insertAbsenceSchema>;
export type InsertRemark = z.infer<typeof insertRemarkSchema>;
export type InsertTest = z.infer<typeof insertTestSchema>;
export type InsertTheme = z.infer<typeof insertThemeSchema>;
export type InsertSchedule = z.infer<typeof insertScheduleSchema>;
