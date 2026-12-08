export interface Major {
  id: string;
  code: string;
  name: string;
  description?: string;
  status: "ACTIVE" | "INACTIVE";
  allowRegistration: boolean;
  displayOrder: number;
  totalClasses?: number;
  totalStudents?: number;
  totalQuizzes?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface AcademicClass {
  id: string;
  code: string;
  name: string;
  majorId: string;
  major?: {
    id: string;
    code: string;
    name: string;
  };
  cohort?: string;
  status: "ACTIVE" | "INACTIVE";
  allowRegistration: boolean;
  totalStudents?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface StudentRegistrationPayload {
  fullName: string;
  studentCode: string;
  email: string;
  password: string;
  majorId: string;
  classId?: string | null;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  slug: string;
  description?: string | null;
  credits: number;
  majorId?: string | null;
  status: "ACTIVE" | "INACTIVE";
  major?: {
    id: string;
    code: string;
    name: string;
  } | null;
  totalQuizzes?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateSubjectPayload {
  name: string;
  code?: string;
  slug?: string;
  description?: string;
  credits?: number;
  majorId?: string | null;
  status?: "ACTIVE" | "INACTIVE";
}

export interface BulkImportSubjectsPayload {
  items: Array<{
    name: string;
    code?: string;
    description?: string;
    credits?: number;
    majorId?: string;
    majorCode?: string;
    status?: "ACTIVE" | "INACTIVE";
  }>;
  updateExisting?: boolean;
}

export interface BulkImportSubjectsResponse {
  created: number;
  updated: number;
  skipped: number;
  total: number;
}
