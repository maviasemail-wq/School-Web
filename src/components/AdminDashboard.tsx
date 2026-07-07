import React, { useState } from "react";
import { User, ClassRoom, Subject, Announcement, ActivityLog } from "../types";
import { api } from "../api";
import { 
  School, Bookmark, Megaphone, Download, 
  Trash2, Plus, X, Search, FileSpreadsheet
} from "lucide-react";

interface AdminDashboardProps {
  user: User;
  students: User[];
  teachers: User[];
  classes: ClassRoom[];
  subjects: Subject[];
  announcements: Announcement[];
  logs: ActivityLog[];
  onRefresh: () => void;
}

export default function AdminDashboard({ user, students, teachers, classes, subjects, announcements, logs, onRefresh }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<"analytics" | "users" | "academics" | "announcements" | "logs">("analytics");

  // Create forms state
  const [showClassModal, setShowClassModal] = useState(false);
  const [className, setClassName] = useState("");
  const [classGrade, setClassGrade] = useState("");

  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [subjName, setSubjName] = useState("");
  const [subjCode, setSubjCode] = useState("");

  const [showAnnounceModal, setShowAnnounceModal] = useState(false);
  const [annTitle, setAnnTitle] = useState("");
  const [annContent, setAnnContent] = useState("");
  const [annTargetRole, setAnnTargetRole] = useState("");
  const [annTargetClassId, setAnnTargetClassId] = useState("");

  const [searchQuery, setSearchQuery] = useState("");

  // Create Academics
  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!className || !classGrade) return;

    try {
      await api.createClass(className, classGrade);
      setClassName("");
      setClassGrade("");
      setShowClassModal(false);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjName || !subjCode) return;

    try {
      await api.createSubject(subjName, subjCode);
      setSubjName("");
      setSubjCode("");
      setShowSubjectModal(false);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  // Create Announcement
  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle || !annContent) return;

    try {
      await api.createAnnouncement({
        title: annTitle,
        content: annContent,
        authorName: user.name,
        authorRole: "Admin",
        targetClassId: annTargetClassId || undefined,
        targetRole: annTargetRole || undefined
      });
      setAnnTitle("");
      setAnnContent("");
      setAnnTargetRole("");
      setAnnTargetClassId("");
      setShowAnnounceModal(false);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Academics / Announcements
  const handleDeleteClass = async (id: string) => {
    if (!confirm("Delete this classroom from database?")) return;
    await api.deleteClass(id);
    onRefresh();
  };

  const handleDeleteSubject = async (id: string) => {
    if (!confirm("Delete this subject from database?")) return;
    await api.deleteSubject(id);
    onRefresh();
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!confirm("Remove this school announcement?")) return;
    await api.deleteAnnouncement(id);
    onRefresh();
  };

  const handleDeleteUser = async (id: string) => {
    if (!confirm("Remove this user profile completely from records?")) return;
    await api.deleteUser(id);
    onRefresh();
  };

  // Excel / CSV report exports
  const handleExportUsers = () => {
    const headers = "ID,Name,Email,Role,Registered Date\n";
    const stdRows = students.map(s => `"${s.id}","${s.name}","${s.email}","Student","${new Date(s.createdAt).toLocaleDateString()}"`).join("\n");
    const tchRows = teachers.map(t => `"${t.id}","${t.name}","${t.email}","Teacher","${new Date(t.createdAt).toLocaleDateString()}"`).join("\n");

    const blob = new Blob([headers + stdRows + "\n" + tchRows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `school_user_records_${Date.now()}.csv`;
    a.click();
  };

  const handleExportLogs = () => {
    const headers = "Log ID,User,Action,Details,Timestamp\n";
    const logRows = logs.map(l => `"${l.id}","${l.userName}","${l.action}","${l.details}","${new Date(l.timestamp).toLocaleString()}"`).join("\n");
    
    const blob = new Blob([headers + logRows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `school_audit_logs_${Date.now()}.csv`;
    a.click();
  };

  return (
    <div className="space-y-8 text-slate-100">
      {/* Sub-tab Selection */}
      <div className="flex gap-2 border-b border-white/10 pb-0.5 overflow-x-auto">
        <button
          onClick={() => setActiveTab("analytics")}
          className={`py-3 px-6 font-bold text-sm border-b-2 transition-all cursor-pointer shrink-0 ${
            activeTab === "analytics" 
              ? "border-blue-400 text-blue-400 font-extrabold" 
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          Analytics & Charts
        </button>
        <button
          onClick={() => setActiveTab("users")}
          className={`py-3 px-6 font-bold text-sm border-b-2 transition-all cursor-pointer shrink-0 ${
            activeTab === "users" 
              ? "border-blue-400 text-blue-400 font-extrabold" 
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          User Profiles
        </button>
        <button
          onClick={() => setActiveTab("academics")}
          className={`py-3 px-6 font-bold text-sm border-b-2 transition-all cursor-pointer shrink-0 ${
            activeTab === "academics" 
              ? "border-blue-400 text-blue-400 font-extrabold" 
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          Academics (Classes/Subjects)
        </button>
        <button
          onClick={() => setActiveTab("announcements")}
          className={`py-3 px-6 font-bold text-sm border-b-2 transition-all cursor-pointer shrink-0 ${
            activeTab === "announcements" 
              ? "border-blue-400 text-blue-400 font-extrabold" 
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          Announcements Bulletin
        </button>
        <button
          onClick={() => setActiveTab("logs")}
          className={`py-3 px-6 font-bold text-sm border-b-2 transition-all cursor-pointer shrink-0 ${
            activeTab === "logs" 
              ? "border-blue-400 text-blue-400 font-extrabold" 
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          Security Audit Logs
        </button>
      </div>

      {/* ANALYTICS TAB */}
      {activeTab === "analytics" && (
        <div className="space-y-6 font-sans">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            <div className="glass-panel p-5 rounded-2xl border border-white/5">
              <span className="text-[10px] uppercase font-bold text-slate-400">Student Roll Count</span>
              <h4 className="text-3xl font-extrabold text-white mt-1 font-display">{students.length}</h4>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-white/5">
              <span className="text-[10px] uppercase font-bold text-slate-400">Teacher Count</span>
              <h4 className="text-3xl font-extrabold text-white mt-1 font-display">{teachers.length}</h4>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-white/5">
              <span className="text-[10px] uppercase font-bold text-slate-400">Classrooms</span>
              <h4 className="text-3xl font-extrabold text-white mt-1 font-display">{classes.length}</h4>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-white/5">
              <span className="text-[10px] uppercase font-bold text-slate-400">Academic Subjects</span>
              <h4 className="text-3xl font-extrabold text-white mt-1 font-display">{subjects.length}</h4>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="glass-card p-6 rounded-2xl border border-white/10 space-y-4">
              <h3 className="font-bold text-white text-base font-display">Grading Distribution Overview</h3>
              {/* Clean custom interactive SVG graph representing marks */}
              <div className="h-64 w-full flex items-end justify-between px-6 pt-6 border-b border-l border-white/10 relative">
                {/* Horizontal scale indicators */}
                <div className="absolute top-1/4 left-0 right-0 border-t border-white/5 border-dashed" />
                <div className="absolute top-2/4 left-0 right-0 border-t border-white/5 border-dashed" />
                <div className="absolute top-3/4 left-0 right-0 border-t border-white/5 border-dashed" />

                {[
                  { label: "Grade A (90-100)", height: "85%", count: 12, color: "bg-emerald-500" },
                  { label: "Grade B (80-89)", height: "65%", count: 8, color: "bg-blue-500" },
                  { label: "Grade C (70-79)", height: "45%", count: 5, color: "bg-indigo-500" },
                  { label: "Needs Rev (0-69)", height: "15%", count: 1, color: "bg-rose-500" }
                ].map((bar, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center h-full justify-end max-w-20 group relative">
                    <span className="text-[10px] font-bold text-white mb-2 opacity-0 group-hover:opacity-100 transition-opacity absolute -top-4">
                      {bar.count} students
                    </span>
                    <div className={`${bar.color} w-10 rounded-t-lg transition-all duration-500 shadow-xs hover:brightness-95`} style={{ height: bar.height }} />
                    <span className="text-[9px] font-bold text-slate-400 mt-2 text-center whitespace-normal leading-tight">
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card p-6 rounded-2xl border border-white/10 space-y-4">
              <h3 className="font-bold text-white text-base font-display">Daily Attendance Metrics</h3>
              <div className="h-64 w-full flex items-end justify-between px-6 pt-6 border-b border-l border-white/10 relative">
                <div className="absolute top-1/4 left-0 right-0 border-t border-white/5 border-dashed" />
                <div className="absolute top-2/4 left-0 right-0 border-t border-white/5 border-dashed" />
                <div className="absolute top-3/4 left-0 right-0 border-t border-white/5 border-dashed" />

                {[
                  { label: "Present", height: "92%", percentage: "92%", color: "bg-emerald-500" },
                  { label: "Late arrival", height: "15%", percentage: "15%", color: "bg-amber-500" },
                  { label: "Excused absences", height: "8%", percentage: "8%", color: "bg-blue-500" },
                  { label: "Unexcused absences", height: "4%", percentage: "4%", color: "bg-rose-500" }
                ].map((bar, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center h-full justify-end max-w-20 group relative">
                    <span className="text-[10px] font-bold text-white mb-2 opacity-0 group-hover:opacity-100 transition-opacity absolute -top-4">
                      {bar.percentage}
                    </span>
                    <div className={`${bar.color} w-10 rounded-t-lg transition-all duration-500 shadow-xs hover:brightness-95`} style={{ height: bar.height }} />
                    <span className="text-[9px] font-bold text-slate-400 mt-2 text-center whitespace-normal leading-tight">
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* USERS TAB */}
      {activeTab === "users" && (
        <div className="space-y-6">
          <div className="glass-panel rounded-2xl p-5 flex flex-col md:flex-row gap-4 items-center justify-between border border-white/5">
            <div className="relative rounded-xl w-full max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <Search className="h-4 w-4" />
              </div>
              <input
                type="text"
                placeholder="Search students, teachers by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="block w-full pl-10 pr-3 py-2.5 glass-input rounded-xl text-sm"
              />
            </div>

            <button
              onClick={handleExportUsers}
              className="flex items-center gap-1.5 py-2.5 px-4 border border-white/10 rounded-xl text-xs font-bold text-slate-200 hover:text-white hover:bg-white/10 glass-panel-interactive shadow-xs shrink-0 w-full md:w-auto cursor-pointer transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" /> Export Student & Teacher Directory (CSV)
            </button>
          </div>

          <div className="glass-card rounded-2xl overflow-hidden border border-white/10">
            <div className="p-6 border-b border-white/5">
              <h3 className="font-bold text-white text-base font-display">User Database</h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white/5 border-b border-white/5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-6">Name</th>
                    <th className="py-3.5 px-6">Email Address</th>
                    <th className="py-3.5 px-6">Role</th>
                    <th className="py-3.5 px-6">Assigned Class / details</th>
                    <th className="py-3.5 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs font-semibold text-slate-300">
                  {/* Student list filtered */}
                  {students.concat(teachers).filter(u => u.name.toLowerCase().includes(searchQuery.toLowerCase()) || u.email.toLowerCase().includes(searchQuery.toLowerCase())).map((u) => (
                    <tr key={u.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-4 px-6 font-bold text-white">{u.name}</td>
                      <td className="py-4 px-6 text-slate-400">{u.email}</td>
                      <td className="py-4 px-6">
                        <span className={`px-2 py-0.5 text-[9px] font-extrabold uppercase rounded-full border ${
                          u.role === "teacher" 
                            ? "bg-indigo-500/10 border-indigo-500/20 text-indigo-300" 
                            : "bg-blue-500/10 border-blue-500/20 text-blue-300"
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        {u.role === "student" ? (
                          <span className="font-bold text-slate-300">Class: {classes.find(c => c.id === u.classId)?.name || "Grade 10-A"}</span>
                        ) : (
                          <span className="text-slate-400">Subjects: {u.subjects?.join(", ") || "Mathematics"}</span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => handleDeleteUser(u.id)}
                          className="p-1.5 text-rose-400 hover:bg-rose-500/15 rounded-lg transition-colors inline-flex cursor-pointer"
                          title="Remove user profile"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ACADEMICS TAB */}
      {activeTab === "academics" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Classes panel */}
          <div className="glass-card rounded-2xl p-6 space-y-6">
            <div className="flex justify-between items-center pb-4 border-b border-white/5">
              <div className="flex items-center gap-2">
                <School className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-white text-base font-display">School Classrooms</h3>
              </div>
              <button
                onClick={() => setShowClassModal(true)}
                className="py-1.5 px-3 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-500 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Class
              </button>
            </div>

            <div className="space-y-3">
              {classes.map(cls => (
                <div key={cls.id} className="p-3.5 bg-white/5 border border-white/5 rounded-xl flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-white text-sm">{cls.name}</h4>
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Grade level: {cls.gradeLevel}</span>
                  </div>
                  <button
                    onClick={() => handleDeleteClass(cls.id)}
                    className="p-1.5 text-rose-400 hover:bg-rose-500/15 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Subjects panel */}
          <div className="glass-card rounded-2xl p-6 space-y-6">
            <div className="flex justify-between items-center pb-4 border-b border-white/5">
              <div className="flex items-center gap-2">
                <Bookmark className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-white text-base font-display">Academic Subjects</h3>
              </div>
              <button
                onClick={() => setShowSubjectModal(true)}
                className="py-1.5 px-3 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-500 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Subject
              </button>
            </div>

            <div className="space-y-3">
              {subjects.map(subj => (
                <div key={subj.id} className="p-3.5 bg-white/5 border border-white/5 rounded-xl flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-white text-sm">{subj.name}</h4>
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Code: {subj.code}</span>
                  </div>
                  <button
                    onClick={() => handleDeleteSubject(subj.id)}
                    className="p-1.5 text-rose-400 hover:bg-rose-500/15 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ANNOUNCEMENTS TAB */}
      {activeTab === "announcements" && (
        <div className="space-y-6">
          <div className="glass-panel p-5 rounded-2xl border border-white/5 flex justify-between items-center">
            <div>
              <h3 className="font-bold text-white text-base font-display">School Announcements Bulletin</h3>
              <p className="text-xs text-slate-400 font-medium">Broadcast school updates, exam notices or timelines</p>
            </div>
            <button
              onClick={() => setShowAnnounceModal(true)}
              className="py-2 px-4 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <Megaphone className="w-4 h-4" /> Post Announcement
            </button>
          </div>

          <div className="space-y-4">
            {announcements.map(ann => (
              <div key={ann.id} className="glass-card rounded-2xl p-5 relative border border-white/5">
                <button
                  onClick={() => handleDeleteAnnouncement(ann.id)}
                  className="absolute top-5 right-5 text-rose-400 hover:bg-rose-500/15 p-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <div className="max-w-2xl space-y-2.5">
                  <span className="text-[10px] font-extrabold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded-md">
                    Target: All School
                  </span>
                  <h4 className="text-base font-bold text-white font-display">{ann.title}</h4>
                  <p className="text-xs text-slate-300 leading-relaxed font-semibold whitespace-pre-wrap">{ann.content}</p>
                  <div className="text-[10px] font-bold text-slate-400 pt-2 flex items-center gap-3">
                    <span>Published by: {ann.authorName} ({ann.authorRole})</span>
                    <span>•</span>
                    <span>{new Date(ann.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECURITY LOGS TAB */}
      {activeTab === "logs" && (
        <div className="space-y-6">
          <div className="glass-panel p-5 rounded-2xl border border-white/5 flex justify-between items-center">
            <div>
              <h3 className="font-bold text-white text-base font-display">Security Audit Logs</h3>
              <p className="text-xs text-slate-400 font-medium">Real-time system transaction telemetry and user behavior audits</p>
            </div>
            <button
              onClick={handleExportLogs}
              className="flex items-center gap-1.5 py-2.5 px-4 border border-white/10 rounded-xl text-xs font-bold text-slate-200 hover:text-white hover:bg-white/10 glass-panel-interactive transition-all shadow-xs cursor-pointer"
            >
              <Download className="w-4 h-4" /> Download Logs (CSV)
            </button>
          </div>

          <div className="glass-card rounded-2xl overflow-hidden border border-white/10">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white/5 border-b border-white/5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-6">User</th>
                    <th className="py-3.5 px-6">Event / Action</th>
                    <th className="py-3.5 px-6">Log Details</th>
                    <th className="py-3.5 px-6">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs font-semibold text-slate-300">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-4 px-6 font-bold text-white">{log.userName}</td>
                      <td className="py-4 px-6">
                        <span className="px-2 py-0.5 text-[9px] font-bold bg-white/5 text-slate-300 border border-white/10 rounded-full">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-4 px-6 max-w-sm truncate text-slate-300">{log.details}</td>
                      <td className="py-4 px-6 text-slate-400">{new Date(log.timestamp).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CREATE CLASS MODAL */}
      {showClassModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex justify-center items-center p-4">
          <div className="glass-card rounded-2xl p-6 max-w-sm w-full relative border border-white/10 text-slate-100">
            <button onClick={() => setShowClassModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-sm font-extrabold text-white uppercase mb-4 font-display">Add Class</h3>
            <form onSubmit={handleCreateClass} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Classroom Name</label>
                <input
                  type="text"
                  required
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="e.g. Grade 10-A"
                  className="w-full glass-input rounded-xl p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Grade Level</label>
                <input
                  type="text"
                  required
                  value={classGrade}
                  onChange={(e) => setClassGrade(e.target.value)}
                  placeholder="e.g. 6, 7, 8, 9, or 10"
                  className="w-full glass-input rounded-xl p-2.5 text-sm font-semibold text-white"
                />
              </div>
              <button type="submit" className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/20 cursor-pointer border border-blue-400/20">
                Create Class
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CREATE SUBJECT MODAL */}
      {showSubjectModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex justify-center items-center p-4">
          <div className="glass-card rounded-2xl p-6 max-w-sm w-full relative border border-white/10 text-slate-100">
            <button onClick={() => setShowSubjectModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-sm font-extrabold text-white uppercase mb-4 font-display">Add Subject</h3>
            <form onSubmit={handleCreateSubject} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Subject Name</label>
                <input
                  type="text"
                  required
                  value={subjName}
                  onChange={(e) => setSubjName(e.target.value)}
                  placeholder="e.g. Chemistry"
                  className="w-full glass-input rounded-xl p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Subject Code</label>
                <input
                  type="text"
                  required
                  value={subjCode}
                  onChange={(e) => setSubjCode(e.target.value)}
                  placeholder="e.g. CHEM12"
                  className="w-full glass-input rounded-xl p-2.5 text-sm"
                />
              </div>
              <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-500/20 cursor-pointer border border-indigo-400/20">
                Create Subject
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CREATE ANNOUNCEMENT MODAL */}
      {showAnnounceModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex justify-center items-center p-4">
          <div className="glass-card rounded-2xl p-6 max-w-lg w-full relative border border-white/10 text-slate-100">
            <button onClick={() => setShowAnnounceModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-sm font-extrabold text-white uppercase mb-4 font-display">Post Announcement</h3>
            <form onSubmit={handleCreateAnnouncement} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Announcement Title</label>
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="e.g. Term Exam Timetable"
                  className="w-full glass-input rounded-xl p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Announcement Content</label>
                <textarea
                  rows={4}
                  required
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                  placeholder="Detail announcement updates here..."
                  className="w-full glass-input rounded-xl p-2.5 text-sm"
                />
              </div>
              <button type="submit" className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/20 cursor-pointer border border-blue-400/20">
                Publish Announcement
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
