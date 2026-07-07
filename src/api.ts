import { 
  User, ClassRoom, Subject, Assignment, 
  Submission, Announcement, Notification, 
  ActivityLog, Attendance 
} from "./types";

// Base API handler
const API_BASE = "";

export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    }
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || `HTTP error! Status: ${response.status}`);
  }
  return response.json();
}

export const api = {
  // Auth
  async login(email: string, password: string): Promise<{ user: User }> {
    return apiFetch<{ user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
  },

  async register(data: any): Promise<{ user: User }> {
    return apiFetch<{ user: User }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async updateProfile(id: string, updates: Partial<User>): Promise<{ user: User }> {
    return apiFetch<{ user: User }>("/api/auth/profile", {
      method: "PUT",
      body: JSON.stringify({ id, ...updates })
    });
  },

  async changePassword(data: any): Promise<{ success: boolean }> {
    return apiFetch<{ success: boolean }>("/api/auth/change-password", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  // File upload helper (translates to base64 and posts to backend)
  async uploadFile(file: File): Promise<{ name: string; url: string; size: number }> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        try {
          const result = await apiFetch<{ name: string; url: string; size: number }>("/api/upload", {
            method: "POST",
            body: JSON.stringify({
              filename: file.name,
              base64Data: reader.result as string
            })
          });
          resolve(result);
        } catch (e) {
          reject(e);
        }
      };
      reader.onerror = (error) => reject(error);
    });
  },

  // Classes
  async getClasses(): Promise<ClassRoom[]> {
    return apiFetch<ClassRoom[]>("/api/classes");
  },

  async createClass(name: string, gradeLevel: string): Promise<ClassRoom> {
    return apiFetch<ClassRoom>("/api/classes", {
      method: "POST",
      body: JSON.stringify({ name, gradeLevel })
    });
  },

  async deleteClass(id: string): Promise<void> {
    return apiFetch<void>(`/api/classes/${id}`, { method: "DELETE" });
  },

  // Subjects
  async getSubjects(): Promise<Subject[]> {
    return apiFetch<Subject[]>("/api/subjects");
  },

  async createSubject(name: string, code: string): Promise<Subject> {
    return apiFetch<Subject>("/api/subjects", {
      method: "POST",
      body: JSON.stringify({ name, code })
    });
  },

  async deleteSubject(id: string): Promise<void> {
    return apiFetch<void>(`/api/subjects/${id}`, { method: "DELETE" });
  },

  // Users (Admin)
  async getStudents(): Promise<User[]> {
    return apiFetch<User[]>("/api/students");
  },

  async getTeachers(): Promise<User[]> {
    return apiFetch<User[]>("/api/teachers");
  },

  async deleteUser(id: string): Promise<void> {
    return apiFetch<void>(`/api/users/${id}`, { method: "DELETE" });
  },

  // Assignments
  async getAssignments(): Promise<Assignment[]> {
    return apiFetch<Assignment[]>("/api/assignments");
  },

  async createAssignment(data: any): Promise<Assignment> {
    return apiFetch<Assignment>("/api/assignments", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async updateAssignment(id: string, updates: any): Promise<Assignment> {
    return apiFetch<Assignment>(`/api/assignments/${id}`, {
      method: "PUT",
      body: JSON.stringify(updates)
    });
  },

  async deleteAssignment(id: string, teacherId: string, teacherName: string): Promise<void> {
    return apiFetch<void>(`/api/assignments/${id}?teacherId=${teacherId}&teacherName=${encodeURIComponent(teacherName)}`, {
      method: "DELETE"
    });
  },

  // Submissions
  async getSubmissions(): Promise<Submission[]> {
    return apiFetch<Submission[]>("/api/submissions");
  },

  async submitHomework(submissionId: string, data: { studentId: string; studentName: string; files: any[]; comments: string }): Promise<Submission> {
    return apiFetch<Submission>(`/api/submissions/${submissionId}/submit`, {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async submitGeneralHomework(data: {
    studentId: string;
    studentName: string;
    className: string;
    title: string;
    subjectName: string;
    teacherId?: string;
    teacherName?: string;
    files: any[];
    comments: string;
  }): Promise<Submission> {
    return apiFetch<Submission>("/api/submissions/general", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async gradeSubmission(submissionId: string, data: { teacherId: string; teacherName: string; marks: number; feedback: string; impression?: string }): Promise<Submission> {
    return apiFetch<Submission>(`/api/submissions/${submissionId}/grade`, {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async rejectSubmission(submissionId: string, data: { teacherId: string; teacherName: string; feedback: string }): Promise<Submission> {
    return apiFetch<Submission>(`/api/submissions/${submissionId}/reject`, {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async runAIAnalysis(submissionId: string, data: { studentComments: string; submittedText?: string }): Promise<Partial<Submission>> {
    return apiFetch<Partial<Submission>>(`/api/submissions/${submissionId}/ai-analyze`, {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  // Attendance
  async getAttendance(): Promise<Attendance[]> {
    return apiFetch<Attendance[]>("/api/attendance");
  },

  async saveAttendance(records: any[]): Promise<{ success: boolean }> {
    return apiFetch<{ success: boolean }>("/api/attendance", {
      method: "POST",
      body: JSON.stringify({ records })
    });
  },

  // Announcements
  async getAnnouncements(): Promise<Announcement[]> {
    return apiFetch<Announcement[]>("/api/announcements");
  },

  async createAnnouncement(data: any): Promise<Announcement> {
    return apiFetch<Announcement>("/api/announcements", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async deleteAnnouncement(id: string): Promise<void> {
    return apiFetch<void>(`/api/announcements/${id}`, { method: "DELETE" });
  },

  // Notifications
  async getNotifications(userId: string): Promise<Notification[]> {
    return apiFetch<Notification[]>(`/api/notifications/${userId}`);
  },

  async markNotificationRead(id: string): Promise<void> {
    return apiFetch<void>(`/api/notifications/${id}/read`, { method: "POST" });
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    return apiFetch<void>(`/api/notifications/user/${userId}/read-all`, { method: "POST" });
  },

  // Admin Logs & Stats
  async getActivityLogs(): Promise<ActivityLog[]> {
    return apiFetch<ActivityLog[]>("/api/admin/logs");
  },

  async getAdminStats(): Promise<any> {
    return apiFetch<any>("/api/admin/stats");
  }
};
