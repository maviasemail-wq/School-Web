import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { 
  User, UserRole, ClassRoom, Subject, Assignment, 
  Submission, SubmissionStatus, Announcement, 
  Notification, ActivityLog, Attendance 
} from "./src/types";

// Setup Google Gen AI client safely
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key) {
      aiClient = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
  }
  return aiClient;
}

const DATA_FILE = path.join(process.cwd(), "db.json");

interface DBData {
  users: Record<string, User & { passwordHash: string }>;
  classes: Record<string, ClassRoom>;
  subjects: Record<string, Subject>;
  assignments: Record<string, Assignment>;
  submissions: Record<string, Submission>;
  announcements: Record<string, Announcement>;
  notifications: Record<string, Notification>;
  activityLogs: ActivityLog[];
  attendance: Record<string, Attendance>;
}

// Pre-seeded data
const DEFAULT_DATA: DBData = {
  users: {
    "admin-1": {
      id: "admin-1",
      name: "Principal Arthur Pendelton",
      email: "admin@school.com",
      role: UserRole.ADMIN,
      passwordHash: "admin123", // Simple hash/plain password for easier access
      avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150",
      createdAt: new Date().toISOString()
    },
    "admin-mavia": {
      id: "admin-mavia",
      name: "Admin Mavia",
      email: "maviasemail@gmail.com",
      role: UserRole.ADMIN,
      passwordHash: "admin123",
      avatar: "https://api.dicebear.com/7.x/adventurer/svg?seed=Emma",
      createdAt: new Date().toISOString()
    },
    "teacher-1": {
      id: "teacher-1",
      name: "Mr. John Doe",
      email: "john.doe@school.com",
      role: UserRole.TEACHER,
      passwordHash: "teacher123",
      avatar: "https://images.unsplash.com/photo-1531427186611-ecfd6d936c79?w=150",
      subjects: ["Mathematics", "Physics"],
      classes: ["Grade 10-A", "Grade 11-B"],
      createdAt: new Date().toISOString()
    },
    "teacher-2": {
      id: "teacher-2",
      name: "Mrs. Jane Smith",
      email: "jane.smith@school.com",
      role: UserRole.TEACHER,
      passwordHash: "teacher123",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
      subjects: ["English", "Chemistry"],
      classes: ["Grade 10-A", "Grade 12-C"],
      createdAt: new Date().toISOString()
    },
    "student-1": {
      id: "student-1",
      name: "Alice Cooper",
      email: "alice@school.com",
      role: UserRole.STUDENT,
      passwordHash: "student123",
      avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150",
      classId: "class-1", // Grade 10-A
      createdAt: new Date().toISOString()
    },
    "student-2": {
      id: "student-2",
      name: "Bob Dylan",
      email: "bob@school.com",
      role: UserRole.STUDENT,
      passwordHash: "student123",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
      classId: "class-1", // Grade 10-A
      createdAt: new Date().toISOString()
    },
    "student-3": {
      id: "student-3",
      name: "Charlie Brown",
      email: "charlie@school.com",
      role: UserRole.STUDENT,
      passwordHash: "student123",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
      classId: "class-2", // Grade 11-B
      createdAt: new Date().toISOString()
    }
  },
  classes: {
    "class-1": { id: "class-1", name: "Grade 10-A", gradeLevel: "10" },
    "class-2": { id: "class-2", name: "Grade 11-B", gradeLevel: "11" },
    "class-3": { id: "class-3", name: "Grade 12-C", gradeLevel: "12" }
  },
  subjects: {
    "sub-1": { id: "sub-1", name: "Mathematics", code: "MATH10" },
    "sub-2": { id: "sub-2", name: "Physics", code: "PHYS10" },
    "sub-3": { id: "sub-3", name: "English", code: "ENGL11" },
    "sub-4": { id: "sub-4", name: "Chemistry", code: "CHEM12" }
  },
  assignments: {
    "assign-1": {
      id: "assign-1",
      title: "Quadratic Equations Worksheet",
      description: "Solve all 10 problems on quadratic equations. Show your step-by-step working clearly for full credit.",
      dueDate: new Date(Date.now() + 86400000 * 3).toISOString(), // 3 days from now
      classId: "class-1",
      className: "Grade 10-A",
      subjectId: "sub-1",
      subjectName: "Mathematics",
      teacherId: "teacher-1",
      teacherName: "Mr. John Doe",
      totalMarks: 100,
      files: [{ name: "quad_equations_problems.pdf", url: "#", size: 1245000 }],
      teacherNotes: "Remember the quadratic formula: x = (-b ± √(b² - 4ac)) / 2a",
      createdAt: new Date(Date.now() - 86400000).toISOString()
    },
    "assign-2": {
      id: "assign-2",
      title: "Newton's Laws Lab Report",
      description: "Complete and submit your lab report on the experiments regarding Newton's Second Law of Motion.",
      dueDate: new Date(Date.now() + 86400000 * 5).toISOString(), // 5 days from now
      classId: "class-1",
      className: "Grade 10-A",
      subjectId: "sub-2",
      subjectName: "Physics",
      teacherId: "teacher-1",
      teacherName: "Mr. John Doe",
      totalMarks: 100,
      files: [{ name: "newton_laws_guidelines.pdf", url: "#", size: 980000 }],
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
    },
    "assign-3": {
      id: "assign-3",
      title: "Shakespearean Essay",
      description: "Write an analytical essay on the theme of ambition in Macbeth. Maximum 1500 words.",
      dueDate: new Date(Date.now() - 86400000).toISOString(), // 1 day ago (Overdue if not submitted)
      classId: "class-1",
      className: "Grade 10-A",
      subjectId: "sub-3",
      subjectName: "English",
      teacherId: "teacher-2",
      teacherName: "Mrs. Jane Smith",
      totalMarks: 100,
      files: [{ name: "macbeth_essay_rubric.docx", url: "#", size: 540000 }],
      createdAt: new Date(Date.now() - 86400000 * 4).toISOString()
    }
  },
  submissions: {
    "subm-1": {
      id: "subm-1",
      assignmentId: "assign-1",
      assignmentTitle: "Quadratic Equations Worksheet",
      studentId: "student-1",
      studentName: "Alice Cooper",
      className: "Grade 10-A",
      subjectName: "Mathematics",
      dueDate: new Date(Date.now() + 86400000 * 3).toISOString(),
      files: [{ name: "alice_math_solutions.pdf", url: "#", size: 2450000 }],
      comments: "I solved all the problems but I was a bit confused about problem 7. Hope my steps are right!",
      submittedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      status: SubmissionStatus.SUBMITTED
    },
    "subm-2": {
      id: "subm-2",
      assignmentId: "assign-3",
      assignmentTitle: "Shakespearean Essay",
      studentId: "student-1",
      studentName: "Alice Cooper",
      className: "Grade 10-A",
      subjectName: "English",
      dueDate: new Date(Date.now() - 86400000).toISOString(),
      files: [{ name: "macbeth_ambition_essay_alice.pdf", url: "#", size: 1850000 }],
      comments: "Here is my analysis of Macbeth's ambition. Really enjoyed this assignment!",
      submittedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      status: SubmissionStatus.GRADED,
      marks: 92,
      feedback: "Excellent essay, Alice! Your thesis is clear, and you have provided deep textual analysis of the soliloquies.",
      aiGrammarCheck: "Grammar is 98% accurate. Detected a couple of minor comma splices on Page 3, but overall composition and style are highly polished.",
      aiSummary: "The student provides a solid analytical defense of Macbeth's inner psychological decline driven by Lady Macbeth's persuasion, matching the Shakespearean prompts correctly.",
      aiSuggestedMarks: 94,
      aiFeedback: "Strong composition and vocabulary. Consider refining the paragraph transition on page 2 for smoother structural cohesion."
    },
    "subm-3": {
      id: "subm-3",
      assignmentId: "assign-1",
      assignmentTitle: "Quadratic Equations Worksheet",
      studentId: "student-2",
      studentName: "Bob Dylan",
      className: "Grade 10-A",
      subjectName: "Mathematics",
      dueDate: new Date(Date.now() + 86400000 * 3).toISOString(),
      files: [],
      status: SubmissionStatus.PENDING
    },
    "subm-4": {
      id: "subm-4",
      assignmentId: "assign-2",
      assignmentTitle: "Newton's Laws Lab Report",
      studentId: "student-1",
      studentName: "Alice Cooper",
      className: "Grade 10-A",
      subjectName: "Physics",
      dueDate: new Date(Date.now() + 86400000 * 5).toISOString(),
      files: [],
      status: SubmissionStatus.PENDING
    },
    "subm-5": {
      id: "subm-5",
      assignmentId: "assign-3",
      assignmentTitle: "Shakespearean Essay",
      studentId: "student-2",
      studentName: "Bob Dylan",
      className: "Grade 10-A",
      subjectName: "English",
      dueDate: new Date(Date.now() - 86400000).toISOString(),
      files: [],
      status: SubmissionStatus.OVERDUE
    }
  },
  announcements: {
    "ann-1": {
      id: "ann-1",
      title: "School Sports Day 2026",
      content: "The Annual School Sports Day is scheduled for next Friday, July 17th. Participation is highly encouraged. Regular classes will be suspended for the day.",
      authorName: "Principal Arthur Pendelton",
      authorRole: "Admin",
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
    },
    "ann-2": {
      id: "ann-2",
      title: "Mid-term Exam Schedule Released",
      content: "The mid-term examination timetable is now available on the school bulletin board. Exams will commence from August 1st. Make sure to download your study guides early.",
      authorName: "Principal Arthur Pendelton",
      authorRole: "Admin",
      createdAt: new Date().toISOString()
    }
  },
  notifications: {
    "not-1": {
      id: "not-1",
      userId: "student-1",
      title: "New Assignment Posted",
      message: "Mr. John Doe posted: Quadratic Equations Worksheet. Due in 3 days.",
      read: false,
      createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      type: "assignment"
    },
    "not-2": {
      id: "not-2",
      userId: "student-1",
      title: "Assignment Graded",
      message: "Mrs. Jane Smith graded your Shakespearean Essay. Mark: 92/100.",
      read: false,
      createdAt: new Date(Date.now() - 3600000 * 22).toISOString(),
      type: "grade"
    }
  },
  activityLogs: [
    {
      id: "log-1",
      userId: "admin-1",
      userName: "Principal Arthur Pendelton",
      action: "System Bootstrapped",
      details: "School Homework Management System successfully pre-seeded with initial academic records.",
      timestamp: new Date(Date.now() - 86400000 * 5).toISOString()
    },
    {
      id: "log-2",
      userId: "teacher-1",
      userName: "Mr. John Doe",
      action: "Create Assignment",
      details: "Created assignment 'Quadratic Equations Worksheet' for Grade 10-A",
      timestamp: new Date(Date.now() - 86400000).toISOString()
    },
    {
      id: "log-3",
      userId: "student-1",
      userName: "Alice Cooper",
      action: "Submit Homework",
      details: "Submitted assignment solution 'alice_math_solutions.pdf' for Quadratic Equations Worksheet",
      timestamp: new Date(Date.now() - 3600000 * 2).toISOString()
    }
  ],
  attendance: {
    "att-1": { id: "att-1", studentId: "student-1", studentName: "Alice Cooper", classId: "class-1", className: "Grade 10-A", date: new Date().toISOString().split('T')[0], status: "present" },
    "att-2": { id: "att-2", studentId: "student-2", studentName: "Bob Dylan", classId: "class-1", className: "Grade 10-A", date: new Date().toISOString().split('T')[0], status: "late" },
    "att-3": { id: "att-3", studentId: "student-3", studentName: "Charlie Brown", classId: "class-2", className: "Grade 11-B", date: new Date().toISOString().split('T')[0], status: "present" }
  }
};

// Global DB class that acts as the driver
class SchoolDB {
  private data: DBData = { ...DEFAULT_DATA };

  constructor() {
    this.load();
    this.ensureMaviaAdmin();
  }

  private ensureMaviaAdmin() {
    const maviaEmail = "maviasemail@gmail.com";
    const existing = this.getUserByEmail(maviaEmail);
    if (!existing) {
      const id = "admin-mavia";
      this.data.users[id] = {
        id,
        name: "Admin Mavia",
        email: maviaEmail,
        role: UserRole.ADMIN,
        passwordHash: "admin123",
        avatar: "https://api.dicebear.com/7.x/adventurer/svg?seed=Emma",
        createdAt: new Date().toISOString()
      };
      this.logActivity(id, "Admin Mavia", "System Initialization", "Admin account for maviasemail@gmail.com pre-seeded automatically.");
      this.save();
    } else {
      let changed = false;
      if (existing.role !== UserRole.ADMIN) {
        existing.role = UserRole.ADMIN;
        changed = true;
      }
      // Access the internal user entry to update passwordHash
      const userKey = Object.keys(this.data.users).find(k => this.data.users[k].email.toLowerCase() === maviaEmail.toLowerCase());
      if (userKey && this.data.users[userKey].passwordHash !== "admin123") {
        this.data.users[userKey].passwordHash = "admin123";
        changed = true;
      }
      if (changed) {
        this.save();
      }
    }
  }

  private load() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const fileContent = fs.readFileSync(DATA_FILE, "utf-8");
        this.data = JSON.parse(fileContent);
        // Sync preseeded records just in case file was cleared
        if (!this.data.users || Object.keys(this.data.users).length === 0) {
          this.data = { ...DEFAULT_DATA };
          this.save();
        }
      } else {
        this.data = { ...DEFAULT_DATA };
        this.save();
      }
    } catch (e) {
      console.error("Error loading DB file, fallback to default", e);
      this.data = { ...DEFAULT_DATA };
    }
  }

  private save() {
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), "utf-8");
    } catch (e) {
      console.error("Error writing to DB file", e);
    }
  }

  // Activity Log helper
  logActivity(userId: string, userName: string, action: string, details: string) {
    const log: ActivityLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      userId,
      userName,
      action,
      details,
      timestamp: new Date().toISOString()
    };
    this.data.activityLogs.unshift(log);
    // Keep last 500 logs
    if (this.data.activityLogs.length > 500) {
      this.data.activityLogs = this.data.activityLogs.slice(0, 500);
    }
    this.save();
  }

  // Auth Functions
  getUserByEmail(email: string) {
    return Object.values(this.data.users).find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  getUserById(id: string) {
    return this.data.users[id];
  }

  createUser(name: string, email: string, role: UserRole, passwordHash: string, classId?: string, subjects?: string[]) {
    const id = `user-${Date.now()}`;
    const newUser = {
      id,
      name,
      email,
      role,
      passwordHash,
      createdAt: new Date().toISOString(),
      avatar: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name)}`,
      classId,
      subjects,
      classes: role === UserRole.TEACHER ? ["Grade 10-A", "Grade 11-B", "Grade 12-C"] : undefined
    };
    this.data.users[id] = newUser;
    if (role === UserRole.STUDENT && classId) {
      Object.values(this.data.assignments).forEach(assignment => {
        if (assignment.classId === classId) {
          const subId = `subm-${Date.now()}-${id}`;
          this.data.submissions[subId] = {
            id: subId,
            assignmentId: assignment.id,
            assignmentTitle: assignment.title,
            studentId: id,
            studentName: name,
            className: assignment.className,
            subjectName: assignment.subjectName,
            dueDate: assignment.dueDate,
            files: [],
            status: SubmissionStatus.PENDING
          };
        }
      });
    }
    this.logActivity(id, name, "Sign Up", `Registered as a ${role}`);
    this.save();
    return newUser;
  }

  updateUser(id: string, updates: Partial<User>) {
    const user = this.data.users[id];
    if (!user) return null;
    this.data.users[id] = { ...user, ...updates } as any;
    this.logActivity(id, user.name, "Update Profile", `Updated personal profile properties`);
    this.save();
    return this.data.users[id];
  }

  // Student list
  getStudents() {
    return Object.values(this.data.users).filter(u => u.role === UserRole.STUDENT);
  }

  // Teacher list
  getTeachers() {
    return Object.values(this.data.users).filter(u => u.role === UserRole.TEACHER);
  }

  // Class list
  getClasses() {
    return Object.values(this.data.classes);
  }

  addClass(name: string, gradeLevel: string) {
    const id = `class-${Date.now()}`;
    const newClass = { id, name, gradeLevel };
    this.data.classes[id] = newClass;
    this.save();
    return newClass;
  }

  removeClass(id: string) {
    delete this.data.classes[id];
    this.save();
  }

  // Subject list
  getSubjects() {
    return Object.values(this.data.subjects);
  }

  addSubject(name: string, code: string) {
    const id = `sub-${Date.now()}`;
    const newSub = { id, name, code };
    this.data.subjects[id] = newSub;
    this.save();
    return newSub;
  }

  removeSubject(id: string) {
    delete this.data.subjects[id];
    this.save();
  }

  // Assignments
  getAssignments() {
    return Object.values(this.data.assignments);
  }

  createAssignment(assignment: Omit<Assignment, "id" | "createdAt">, teacherId: string, teacherName: string) {
    const id = `assign-${Date.now()}`;
    const newAssignment: Assignment = {
      ...assignment,
      id,
      createdAt: new Date().toISOString()
    };
    this.data.assignments[id] = newAssignment;

    // Automatically create empty/pending submissions for all students in the assigned class
    const students = this.getStudents().filter(s => s.classId === assignment.classId);
    students.forEach(student => {
      const subId = `subm-${Date.now()}-${student.id}`;
      this.data.submissions[subId] = {
        id: subId,
        assignmentId: id,
        assignmentTitle: assignment.title,
        studentId: student.id,
        studentName: student.name,
        className: assignment.className,
        subjectName: assignment.subjectName,
        dueDate: assignment.dueDate,
        files: [],
        status: SubmissionStatus.PENDING
      };

      // Create notification for student
      this.createNotification(student.id, "New Assignment Assigned", `${teacherName} posted a new assignment: '${assignment.title}' in ${assignment.subjectName}. Due date: ${new Date(assignment.dueDate).toLocaleDateString()}`, "assignment");
    });

    this.logActivity(teacherId, teacherName, "Create Assignment", `Created assignment '${assignment.title}' for class '${assignment.className}'`);
    this.save();
    return newAssignment;
  }

  updateAssignment(id: string, updates: Partial<Assignment>, teacherId: string, teacherName: string) {
    const existing = this.data.assignments[id];
    if (!existing) return null;
    this.data.assignments[id] = { ...existing, ...updates } as Assignment;
    this.logActivity(teacherId, teacherName, "Edit Assignment", `Edited assignment '${existing.title}'`);
    this.save();
    return this.data.assignments[id];
  }

  deleteAssignment(id: string, teacherId: string, teacherName: string) {
    const existing = this.data.assignments[id];
    if (!existing) return false;
    delete this.data.assignments[id];
    // Clean up associated submissions
    Object.keys(this.data.submissions).forEach(subId => {
      if (this.data.submissions[subId].assignmentId === id) {
        delete this.data.submissions[subId];
      }
    });
    this.logActivity(teacherId, teacherName, "Delete Assignment", `Deleted assignment '${existing.title}'`);
    this.save();
    return true;
  }

  // Submissions
  getSubmissions() {
    // Check and update overdue statuses on read
    const now = new Date();
    Object.keys(this.data.submissions).forEach(id => {
      const sub = this.data.submissions[id];
      if (sub.status === SubmissionStatus.PENDING && new Date(sub.dueDate) < now) {
        this.data.submissions[id].status = SubmissionStatus.OVERDUE;
      }
    });
    return Object.values(this.data.submissions);
  }

  submitHomework(submissionId: string, studentId: string, studentName: string, files: Array<{ name: string; url: string; size: number }>, comments: string) {
    const sub = this.data.submissions[submissionId];
    if (!sub) return null;

    const updated: Submission = {
      ...sub,
      files,
      comments,
      submittedAt: new Date().toISOString(),
      status: SubmissionStatus.SUBMITTED
    };
    this.data.submissions[submissionId] = updated;

    this.logActivity(studentId, studentName, "Submit Homework", `Submitted assignment '${sub.assignmentTitle}'`);
    this.save();
    return updated;
  }

  createGeneralSubmission(data: {
    studentId: string;
    studentName: string;
    className: string;
    title: string;
    subjectName: string;
    teacherId?: string;
    teacherName?: string;
    files: Array<{ name: string; url: string; size: number }>;
    comments: string;
  }) {
    const id = `subm-${Date.now()}-custom`;
    const newSubmission: Submission = {
      id,
      assignmentId: "custom",
      assignmentTitle: data.title,
      studentId: data.studentId,
      studentName: data.studentName,
      className: data.className,
      subjectName: data.subjectName,
      dueDate: new Date().toISOString(),
      files: data.files,
      comments: data.comments,
      submittedAt: new Date().toISOString(),
      status: SubmissionStatus.SUBMITTED,
      teacherId: data.teacherId,
      teacherName: data.teacherName
    };
    this.data.submissions[id] = newSubmission;

    if (data.teacherId) {
      this.createNotification(
        data.teacherId,
        "New Homework Submitted",
        `${data.studentName} uploaded homework: '${data.title}' in ${data.subjectName}.`,
        "grade"
      );
    }

    this.logActivity(data.studentId, data.studentName, "Submit Custom Homework", `Uploaded custom homework '${data.title}'`);
    this.save();
    return newSubmission;
  }

  gradeSubmission(submissionId: string, teacherId: string, teacherName: string, marks: number, feedback: string, impression?: string) {
    const sub = this.data.submissions[submissionId];
    if (!sub) return null;

    const updated: Submission = {
      ...sub,
      marks,
      feedback,
      impression,
      status: SubmissionStatus.GRADED
    };
    this.data.submissions[submissionId] = updated;

    // Send notification to student
    this.createNotification(
      sub.studentId, 
      "Assignment Graded", 
      `Your assignment '${sub.assignmentTitle}' has been graded. Marks: ${marks}/100. Impression: ${impression || "None"}. Feedback: ${feedback}`, 
      "grade"
    );

    this.logActivity(teacherId, teacherName, "Grade Submission", `Graded submission for student '${sub.studentName}' on '${sub.assignmentTitle}' with marks ${marks}`);
    this.save();
    return updated;
  }

  rejectSubmission(submissionId: string, teacherId: string, teacherName: string, feedback: string) {
    const sub = this.data.submissions[submissionId];
    if (!sub) return null;

    const updated: Submission = {
      ...sub,
      feedback,
      status: SubmissionStatus.REJECTED
    };
    this.data.submissions[submissionId] = updated;

    // Send notification
    this.createNotification(sub.studentId, "Submission Rejected", `Your submission for '${sub.assignmentTitle}' was rejected. Feedback: ${feedback}. Please resubmit.`, "grade");

    this.logActivity(teacherId, teacherName, "Reject Submission", `Rejected submission for '${sub.studentName}' on '${sub.assignmentTitle}'`);
    this.save();
    return updated;
  }

  // AI Helper Analyser on Server
  async runAISubmissionAnalysis(submissionId: string, studentComment: string, submittedText: string): Promise<Partial<Submission> | null> {
    const sub = this.data.submissions[submissionId];
    if (!sub) return null;

    const assignment = this.data.assignments[sub.assignmentId];
    const ai = getGeminiClient();

    if (!ai) {
      // Offline fallback simulations if Gemini key not set
      const score = Math.floor(Math.random() * 20) + 75; // 75-95
      const mockResult: Partial<Submission> = {
        aiGrammarCheck: "Grammar Analysis: 95% perfect accuracy. Excellent structure and dynamic vocabulary.",
        aiSummary: "The submission covers quadratic coefficients, roots evaluation, and shows complete work.",
        aiSuggestedMarks: score,
        aiFeedback: "Excellent problem approach. Keep working on neat algebraic notation for fractions.",
        plagiarismScore: Math.floor(Math.random() * 8), // 0-8%
        missingFilesAlert: sub.files.length === 0
      };
      this.data.submissions[submissionId] = { ...sub, ...mockResult };
      this.save();
      return mockResult;
    }

    try {
      const prompt = `Analyze this homework submission. 
      Assignment Title: ${assignment?.title}
      Assignment Description: ${assignment?.description}
      Student Name: ${sub.studentName}
      Student comments: ${studentComment}
      Submitted file content (simulated): ${submittedText || "(No file body text, analyze based on student's comments and files names: " + sub.files.map(f => f.name).join(", ") + ")"}
      
      Provide a structural JSON response containing:
      1. grammarAnalysis (A string checking English spelling and grammar, or problem-solving clarity for Math/Science)
      2. summary (A concise 1-2 sentence summary of what the homework covers)
      3. suggestedMarks (Integer from 0 to 100 representing suitability)
      4. helpfulFeedback (Constructive advice and critiques)
      5. plagiarismScore (Estimated percentage probability 0-100 of plagiarized content or duplicate)
      6. missingFilesAlert (Boolean: whether the submission seems empty or lacks expected files)`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT" as any,
            properties: {
              grammarAnalysis: { type: "STRING" as any },
              summary: { type: "STRING" as any },
              suggestedMarks: { type: "INTEGER" as any },
              helpfulFeedback: { type: "STRING" as any },
              plagiarismScore: { type: "INTEGER" as any },
              missingFilesAlert: { type: "BOOLEAN" as any }
            },
            required: ["grammarAnalysis", "summary", "suggestedMarks", "helpfulFeedback", "plagiarismScore", "missingFilesAlert"]
          }
        }
      });

      const parsed = JSON.parse(response.text || "{}");
      const aiResult: Partial<Submission> = {
        aiGrammarCheck: parsed.grammarAnalysis,
        aiSummary: parsed.summary,
        aiSuggestedMarks: parsed.suggestedMarks,
        aiFeedback: parsed.helpfulFeedback,
        plagiarismScore: parsed.plagiarismScore,
        missingFilesAlert: parsed.missingFilesAlert
      };

      this.data.submissions[submissionId] = { ...sub, ...aiResult };
      this.save();
      return aiResult;
    } catch (e) {
      console.error("Gemini AI API Call failed:", e);
      // Fallback
      return null;
    }
  }

  // Announcements
  getAnnouncements() {
    return Object.values(this.data.announcements);
  }

  createAnnouncement(title: string, content: string, authorName: string, authorRole: string, targetClassId?: string, targetRole?: string) {
    const id = `ann-${Date.now()}`;
    const newAnn: Announcement = {
      id,
      title,
      content,
      authorName,
      authorRole,
      createdAt: new Date().toISOString(),
      targetClassId,
      targetRole
    };
    this.data.announcements[id] = newAnn;

    // Send notifications to all matching users
    Object.values(this.data.users).forEach(u => {
      let matches = true;
      if (targetRole && u.role !== targetRole) matches = false;
      if (targetClassId && u.classId !== targetClassId) matches = false;

      if (matches) {
        this.createNotification(u.id, "New School Announcement", title, "announcement");
      }
    });

    this.logActivity(targetRole === "admin" ? "admin-1" : "teacher-1", authorName, "Post Announcement", `Posted announcement '${title}'`);
    this.save();
    return newAnn;
  }

  deleteAnnouncement(id: string) {
    delete this.data.announcements[id];
    this.save();
  }

  // Notifications
  getNotifications(userId: string) {
    return Object.values(this.data.notifications).filter(n => n.userId === userId).sort((a,b) => b.createdAt.localeCompare(a.createdAt));
  }

  createNotification(userId: string, title: string, message: string, type: "assignment" | "grade" | "announcement" | "reminder") {
    const id = `not-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    this.data.notifications[id] = {
      id,
      userId,
      title,
      message,
      read: false,
      createdAt: new Date().toISOString(),
      type
    };
    this.save();
  }

  markNotificationRead(id: string) {
    if (this.data.notifications[id]) {
      this.data.notifications[id].read = true;
      this.save();
    }
  }

  markAllNotificationsRead(userId: string) {
    Object.keys(this.data.notifications).forEach(id => {
      if (this.data.notifications[id].userId === userId) {
        this.data.notifications[id].read = true;
      }
    });
    this.save();
  }

  // Attendance
  getAttendance() {
    return Object.values(this.data.attendance);
  }

  saveAttendance(records: Array<Omit<Attendance, "id">>) {
    records.forEach(rec => {
      const key = `${rec.studentId}-${rec.date}`;
      const existing = Object.values(this.data.attendance).find(a => a.studentId === rec.studentId && a.date === rec.date);
      if (existing) {
        this.data.attendance[existing.id].status = rec.status;
      } else {
        const id = `att-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
        this.data.attendance[id] = { id, ...rec };
      }
    });
    this.save();
  }

  // Logs
  getActivityLogs() {
    return this.data.activityLogs;
  }

  // Analytics/Stats for admin
  getAdminStats() {
    const students = this.getStudents();
    const teachers = this.getTeachers();
    const classes = this.getClasses();
    const assignments = this.getAssignments();
    const submissions = this.getSubmissions();

    const graded = submissions.filter(s => s.status === SubmissionStatus.GRADED);
    const avgMarks = graded.length > 0 
      ? Math.round(graded.reduce((acc, s) => acc + (s.marks || 0), 0) / graded.length) 
      : 85;

    return {
      totalStudents: students.length,
      totalTeachers: teachers.length,
      totalClasses: classes.length,
      totalAssignments: assignments.length,
      pendingHomework: submissions.filter(s => s.status === SubmissionStatus.SUBMITTED).length,
      completedHomework: submissions.filter(s => s.status === SubmissionStatus.GRADED).length,
      overdueHomework: submissions.filter(s => s.status === SubmissionStatus.OVERDUE).length,
      averageMarks: avgMarks
    };
  }
}

export const dbInstance = new SchoolDB();
