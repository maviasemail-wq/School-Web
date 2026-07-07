import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { dbInstance } from "./database";
import { UserRole } from "./src/types";

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '30mb' })); // Support uploads up to 30mb
  app.use(express.urlencoded({ extended: true, limit: '30mb' }));

  // Create uploads directory if it doesn't exist
  const uploadsDir = path.join(process.cwd(), "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
  }

  // Serve uploaded files statically
  app.use("/uploads", express.static(uploadsDir));

  // --- API ROUTES ---

  // Auth: Login
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = dbInstance.getUserByEmail(email);
    if (!user || user.passwordHash !== password) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // Return the profile without the password hash
    const { passwordHash, ...profile } = user;
    res.json({ user: profile });
  });

  // Auth: Register
  app.post("/api/auth/register", (req, res) => {
    const { name, email, role, password, classId, subjects } = req.body;
    if (!name || !email || !role || !password) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const existing = dbInstance.getUserByEmail(email);
    if (existing) {
      return res.status(400).json({ error: "User with this email already exists" });
    }

    const newUser = dbInstance.createUser(name, email, role as UserRole, password, classId, subjects);
    const { passwordHash, ...profile } = newUser as any;
    res.json({ user: profile });
  });

  // Auth: Update Profile
  app.put("/api/auth/profile", (req, res) => {
    const { id, name, avatar, classId, subjects } = req.body;
    if (!id) return res.status(400).json({ error: "User ID is required" });

    const updated = dbInstance.updateUser(id, { name, avatar, classId, subjects });
    if (!updated) return res.status(404).json({ error: "User not found" });

    const { passwordHash, ...profile } = updated as any;
    res.json({ user: profile });
  });

  // Auth: Change Password
  app.post("/api/auth/change-password", (req, res) => {
    const { id, currentPassword, newPassword } = req.body;
    if (!id || !currentPassword || !newPassword) {
      return res.status(400).json({ error: "All password fields are required" });
    }

    const user = dbInstance.getUserById(id);
    if (!user || user.passwordHash !== currentPassword) {
      return res.status(400).json({ error: "Incorrect current password" });
    }

    dbInstance.updateUser(id, { passwordHash: newPassword } as any);
    res.json({ success: true });
  });

  // File Upload Endpoint
  app.post("/api/upload", (req, res) => {
    const { filename, base64Data } = req.body;
    if (!filename || !base64Data) {
      return res.status(400).json({ error: "Filename and file data are required" });
    }

    try {
      // Decode base64 and save to uploads folder
      const base64Content = base64Data.split(";base64,").pop();
      const buffer = Buffer.from(base64Content, "base64");
      
      const fileId = `${Date.now()}-${filename}`;
      const destPath = path.join(uploadsDir, fileId);
      fs.writeFileSync(destPath, buffer);

      const fileUrl = `/uploads/${fileId}`;
      res.json({ name: filename, url: fileUrl, size: buffer.length });
    } catch (e) {
      console.error("Upload failed", e);
      res.status(500).json({ error: "File upload failed" });
    }
  });

  // Classes & Subjects
  app.get("/api/classes", (req, res) => {
    res.json(dbInstance.getClasses());
  });

  app.post("/api/classes", (req, res) => {
    const { name, gradeLevel } = req.body;
    if (!name || !gradeLevel) return res.status(400).json({ error: "Name and Grade Level required" });
    const cls = dbInstance.addClass(name, gradeLevel);
    res.json(cls);
  });

  app.delete("/api/classes/:id", (req, res) => {
    dbInstance.removeClass(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/subjects", (req, res) => {
    res.json(dbInstance.getSubjects());
  });

  app.post("/api/subjects", (req, res) => {
    const { name, code } = req.body;
    if (!name || !code) return res.status(400).json({ error: "Name and Code required" });
    const sub = dbInstance.addSubject(name, code);
    res.json(sub);
  });

  app.delete("/api/subjects/:id", (req, res) => {
    dbInstance.removeSubject(req.params.id);
    res.json({ success: true });
  });

  // User Management lists (Admin)
  app.get("/api/students", (req, res) => {
    res.json(dbInstance.getStudents());
  });

  app.get("/api/teachers", (req, res) => {
    res.json(dbInstance.getTeachers());
  });

  app.delete("/api/users/:id", (req, res) => {
    // Delete user from DB directly
    const user = dbInstance.getUserById(req.params.id);
    if (user) {
      const dbDataFile = path.join(process.cwd(), "db.json");
      if (fs.existsSync(dbDataFile)) {
        const fileContent = fs.readFileSync(dbDataFile, "utf-8");
        const data = JSON.parse(fileContent);
        delete data.users[req.params.id];
        fs.writeFileSync(dbDataFile, JSON.stringify(data, null, 2), "utf-8");
      }
    }
    res.json({ success: true });
  });

  // Assignments Management
  app.get("/api/assignments", (req, res) => {
    res.json(dbInstance.getAssignments());
  });

  app.post("/api/assignments", (req, res) => {
    const { title, description, dueDate, classId, className, subjectId, subjectName, totalMarks, files, teacherNotes, teacherId, teacherName } = req.body;
    if (!title || !dueDate || !classId || !subjectId || !teacherId) {
      return res.status(400).json({ error: "Title, Due Date, Class, Subject and Teacher are required" });
    }

    const assignment = dbInstance.createAssignment({
      title,
      description,
      dueDate,
      classId,
      className,
      subjectId,
      subjectName,
      totalMarks: totalMarks || 100,
      files: files || [],
      teacherNotes,
      teacherId,
      teacherName
    }, teacherId, teacherName);

    res.json(assignment);
  });

  app.put("/api/assignments/:id", (req, res) => {
    const { teacherId, teacherName, ...updates } = req.body;
    const updated = dbInstance.updateAssignment(req.params.id, updates, teacherId, teacherName);
    if (!updated) return res.status(404).json({ error: "Assignment not found" });
    res.json(updated);
  });

  app.delete("/api/assignments/:id", (req, res) => {
    const { teacherId, teacherName } = req.query;
    const success = dbInstance.deleteAssignment(req.params.id, teacherId as string, teacherName as string);
    if (!success) return res.status(404).json({ error: "Assignment not found" });
    res.json({ success: true });
  });

  // Submissions Management
  app.get("/api/submissions", (req, res) => {
    res.json(dbInstance.getSubmissions());
  });

  app.post("/api/submissions/:id/submit", (req, res) => {
    const { studentId, studentName, files, comments } = req.body;
    const updated = dbInstance.submitHomework(req.params.id, studentId, studentName, files || [], comments || "");
    if (!updated) return res.status(404).json({ error: "Submission slot not found" });
    res.json(updated);
  });

  app.post("/api/submissions/general", (req, res) => {
    const { studentId, studentName, className, title, subjectName, teacherId, teacherName, files, comments } = req.body;
    if (!studentId || !title || !subjectName) {
      return res.status(400).json({ error: "Student, title, and subject are required" });
    }
    const submission = dbInstance.createGeneralSubmission({
      studentId,
      studentName,
      className,
      title,
      subjectName,
      teacherId,
      teacherName,
      files: files || [],
      comments: comments || ""
    });
    res.json(submission);
  });

  app.post("/api/submissions/:id/grade", (req, res) => {
    const { teacherId, teacherName, marks, feedback, impression } = req.body;
    const updated = dbInstance.gradeSubmission(req.params.id, teacherId, teacherName, marks, feedback, impression);
    if (!updated) return res.status(404).json({ error: "Submission slot not found" });
    res.json(updated);
  });

  app.post("/api/submissions/:id/reject", (req, res) => {
    const { teacherId, teacherName, feedback } = req.body;
    const updated = dbInstance.rejectSubmission(req.params.id, teacherId, teacherName, feedback);
    if (!updated) return res.status(404).json({ error: "Submission slot not found" });
    res.json(updated);
  });

  // AI Submission analysis triggering endpoint
  app.post("/api/submissions/:id/ai-analyze", async (req, res) => {
    const { studentComments, submittedText } = req.body;
    try {
      const aiResults = await dbInstance.runAISubmissionAnalysis(req.params.id, studentComments || "", submittedText || "");
      if (!aiResults) {
        return res.status(500).json({ error: "AI analysis could not be processed" });
      }
      res.json(aiResults);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "AI Analysis internal error" });
    }
  });

  // Attendance Routing
  app.get("/api/attendance", (req, res) => {
    res.json(dbInstance.getAttendance());
  });

  app.post("/api/attendance", (req, res) => {
    const { records } = req.body;
    if (!records || !Array.isArray(records)) {
      return res.status(400).json({ error: "Records array is required" });
    }
    dbInstance.saveAttendance(records);
    res.json({ success: true });
  });

  // Announcements
  app.get("/api/announcements", (req, res) => {
    res.json(dbInstance.getAnnouncements());
  });

  app.post("/api/announcements", (req, res) => {
    const { title, content, authorName, authorRole, targetClassId, targetRole } = req.body;
    if (!title || !content || !authorName) {
      return res.status(400).json({ error: "Title, content and author are required" });
    }
    const ann = dbInstance.createAnnouncement(title, content, authorName, authorRole, targetClassId, targetRole);
    res.json(ann);
  });

  app.delete("/api/announcements/:id", (req, res) => {
    dbInstance.deleteAnnouncement(req.params.id);
    res.json({ success: true });
  });

  // Notifications Routing
  app.get("/api/notifications/:userId", (req, res) => {
    res.json(dbInstance.getNotifications(req.params.userId));
  });

  app.post("/api/notifications/:id/read", (req, res) => {
    dbInstance.markNotificationRead(req.params.id);
    res.json({ success: true });
  });

  app.post("/api/notifications/user/:userId/read-all", (req, res) => {
    dbInstance.markAllNotificationsRead(req.params.userId);
    res.json({ success: true });
  });

  // Admin Logs & Stats
  app.get("/api/admin/logs", (req, res) => {
    res.json(dbInstance.getActivityLogs());
  });

  app.get("/api/admin/stats", (req, res) => {
    res.json(dbInstance.getAdminStats());
  });

  // --- VITE MIDDLEWARE OR STATIC SERVING ---

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
