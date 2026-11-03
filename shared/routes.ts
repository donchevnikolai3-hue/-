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

export type {
  InsertAbsence,
  InsertClass,
  InsertGrade,
  InsertRemark,
  InsertStudent,
  InsertTest,
  InsertTheme,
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
        subjectId: z.string().optional(),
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
        subjectId: z.string().optional(),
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
        201: z.custom<{
          grade: typeof grades.$inferSelect;
          addedToSupport: boolean;
          originalClassName?: string;
        }>(),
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
        subjectId: z.string().optional(),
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
        subjectId: z.string().optional(),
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
