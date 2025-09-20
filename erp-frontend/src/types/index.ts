export interface User {
  id: string;
  username: string;
  sessionId: string;
  erpPermissions: Record<string, string[]>;
}

export interface Student {
  id: string;
  studentId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  dateOfBirth: string;
  enrollmentDate: string;
  graduationDate?: string;
  status: string;
  gpa: number;
  createdAt: string;
  updatedAt: string;
  fullName?: string;
}

export interface PaginationResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface CreateStudentDto {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  dateOfBirth: string;
  enrollmentDate: string;
  status?: string;
}
