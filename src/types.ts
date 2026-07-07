export enum UserRole {
  STUDENT = "student",
  TEACHER = "teacher",
  ADMIN = "admin"
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  classId?: string; // For students
  subjects?: string[]; // For teachers (subject names or IDs)
  classes?: string[]; // For teachers (class names or IDs)
  createdAt: string;
}

export interface ClassRoom {
  id: string;
  name: string;
  gradeLevel: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
  totalMarks: number;
  files: Array<{ name: string; url: string; size: number }>;
  teacherNotes?: string;
  createdAt: string;
}

export enum SubmissionStatus {
  PENDING = "pending",
  SUBMITTED = "submitted",
  GRADED = "graded",
  REJECTED = "rejected",
  OVERDUE = "overdue"
}

export interface Submission {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  studentId: string;
  studentName: string;
  className: string;
  subjectName: string;
  dueDate: string;
  files: Array<{ name: string; url: string; size: number }>;
  comments?: string;
  submittedAt?: string;
  status: SubmissionStatus;
  marks?: number;
  feedback?: string;
  aiGrammarCheck?: string;
  aiSummary?: string;
  aiSuggestedMarks?: number;
  aiFeedback?: string;
  plagiarismScore?: number;
  missingFilesAlert?: boolean;
  teacherId?: string;
  teacherName?: string;
  impression?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  authorName: string;
  authorRole: string;
  targetClassId?: string; // empty means all
  targetRole?: string; // empty means all
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  type: "assignment" | "grade" | "announcement" | "reminder";
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface Attendance {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  date: string;
  status: "present" | "absent" | "late" | "excused";
}

export interface DashboardStats {
  pendingHomework: number;
  completedHomework: number;
  overdueHomework: number;
  averageMarks: number;
  totalStudents?: number;
  totalTeachers?: number;
  totalClasses?: number;
  totalAssignments?: number;
}
