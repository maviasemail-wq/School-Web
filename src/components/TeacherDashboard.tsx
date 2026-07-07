import React, { useState } from "react";
import { User, Assignment, Submission, SubmissionStatus, ClassRoom, Subject } from "../types";
import { api } from "../api";
import { 
  Plus, Calendar, Award, CheckCircle2, AlertTriangle, 
  Trash2, Sparkles, Search, Download, 
  FileCheck, AlertOctagon, RefreshCw, X
} from "lucide-react";

interface TeacherDashboardProps {
  user: User;
  assignments: Assignment[];
  submissions: Submission[];
  classes: ClassRoom[];
  subjects: Subject[];
  students: User[];
  onRefresh: () => void;
}

export default function TeacherDashboard({ user, assignments, submissions, classes, subjects, students, onRefresh }: TeacherDashboardProps) {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<"submissions" | "assignments" | "attendance">("submissions");

  // Create Assignment state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [assignTitle, setAssignTitle] = useState("");
  const [assignDesc, setAssignDesc] = useState("");
  const [assignDueDate, setAssignDueDate] = useState("");
  const [assignClassId, setAssignClassId] = useState("");
  const [assignSubjId, setAssignSubjId] = useState("");
  const [assignMarks, setAssignMarks] = useState(100);
  const [assignNotes, setAssignNotes] = useState("");
  const [assignFiles, setAssignFiles] = useState<any[]>([]);
  const [assignLoading, setAssignLoading] = useState(false);

  // Grading Drawer/Modal state
  const [selectedSubmId, setSelectedSubmId] = useState<string | null>(null);
  const [gradeMarks, setGradeMarks] = useState(0);
  const [gradeFeedback, setGradeFeedback] = useState("");
  const [gradeImpression, setGradeImpression] = useState("");
  const [gradeLoading, setGradeLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  // Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClass, setSelectedClass] = useState("all");
  const [selectedSubject, setSelectedSubject] = useState("all");

  // Attendance state
  const [attendanceClassId, setAttendanceClassId] = useState("class-1");
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, "present" | "absent" | "late" | "excused">>({});
  const [attendanceLoading, setAttendanceLoading] = useState(false);

  const teacherAssignments = assignments.filter(a => a.teacherId === user.id);
  const teacherSubmissions = submissions.filter(s => 
    s.teacherId === user.id || teacherAssignments.some(ta => ta.id === s.assignmentId)
  );

  const activeGradingSubm = submissions.find(s => s.id === selectedSubmId);

  // Filter Submissions
  const filteredSubmissions = teacherSubmissions.filter(sub => {
    const matchesSearch = sub.studentName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          sub.assignmentTitle.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesClass = selectedClass === "all" || sub.className === selectedClass;
    const matchesSubject = selectedSubject === "all" || sub.subjectName === selectedSubject;
    return matchesSearch && matchesClass && matchesSubject;
  });

  // Create Assignment
  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTitle || !assignDueDate || !assignClassId || !assignSubjId) return;

    setAssignLoading(true);
    try {
      const cls = classes.find(c => c.id === assignClassId);
      const subj = subjects.find(s => s.id === assignSubjId);

      await api.createAssignment({
        title: assignTitle,
        description: assignDesc,
        dueDate: new Date(assignDueDate).toISOString(),
        classId: assignClassId,
        className: cls?.name || "Grade 10-A",
        subjectId: assignSubjId,
        subjectName: subj?.name || "Mathematics",
        totalMarks: Number(assignMarks),
        files: assignFiles,
        teacherNotes: assignNotes,
        teacherId: user.id,
        teacherName: user.name
      });

      // Clear form
      setAssignTitle("");
      setAssignDesc("");
      setAssignDueDate("");
      setAssignNotes("");
      setAssignFiles([]);
      setShowCreateModal(false);
      onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setAssignLoading(false);
    }
  };

  const handleDeleteAssignment = async (assignId: string) => {
    if (!confirm("Are you sure you want to delete this assignment worksheet? This will remove related student homework states.")) return;
    try {
      await api.deleteAssignment(assignId, user.id, user.name);
      onRefresh();
    } catch (e) {
      console.error(e);
    }
  };

  // Grade student solution
  const handleGradeSubmission = async (action: "grade" | "reject") => {
    if (!selectedSubmId) return;
    setGradeLoading(true);
    try {
      if (action === "grade") {
        await api.gradeSubmission(selectedSubmId, {
          teacherId: user.id,
          teacherName: user.name,
          marks: Number(gradeMarks),
          feedback: gradeFeedback,
          impression: gradeImpression,
        });
      } else {
        await api.rejectSubmission(selectedSubmId, {
          teacherId: user.id,
          teacherName: user.name,
          feedback: "Submission rejected. Please re-upload.",
        });
      }
      setSelectedSubmId(null);
      onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setGradeLoading(false);
    }
  };

  // Trigger Lovable AI assistance
  const handleTriggerAIAnalysis = async () => {
    if (!selectedSubmId || !activeGradingSubm) return;
    setAiLoading(true);
    try {
      await api.runAIAnalysis(selectedSubmId, {
        studentComments: activeGradingSubm.comments || "",
        submittedText: "We solved the mathematics worksheet on roots of equations by factorizing and verified with discriminant."
      });
      onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setAiLoading(false);
    }
  };

  // Export report
  const handleBulkExportSubmissions = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + ["Student,Assignment,Class,Subject,Date,Marks,Status"].join(",") + "\n"
      + filteredSubmissions.map(s => [
          s.studentName,
          `"${s.assignmentTitle}"`,
          s.className,
          s.subjectName,
          s.submittedAt ? new Date(s.submittedAt).toLocaleDateString() : "-",
          s.marks || 0,
          s.status
        ].join(",")).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `submissions_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Attendance loaders
  const handleAttendanceSearch = async () => {
    setAttendanceLoading(true);
    try {
      const allRecords = await api.getAttendance();
      const records = allRecords.filter(r => r.classId === attendanceClassId && r.date === attendanceDate);
      const newRecs: Record<string, "present" | "absent" | "late" | "excused"> = {};
      records.forEach(r => {
        newRecs[r.studentId] = r.status;
      });
      setAttendanceRecords(newRecs);
    } catch (e) {
      console.error(e);
    } finally {
      setAttendanceLoading(false);
    }
  };

  const handleAttendanceChange = (studentId: string, status: "present" | "absent" | "late" | "excused") => {
    setAttendanceRecords(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const handleSaveAttendance = async () => {
    setAttendanceLoading(true);
    try {
      // Find students in class
      const allStudents = await api.getStudents();
      const classStudents = allStudents.filter(s => s.classId === attendanceClassId);

      const records = classStudents.map(student => ({
        studentId: student.id,
        studentName: student.name,
        classId: attendanceClassId,
        className: classes.find(c => c.id === attendanceClassId)?.name || "Grade 10-A",
        date: attendanceDate,
        status: attendanceRecords[student.id] || "present"
      }));

      await api.saveAttendance(records);
      alert("Attendance records saved successfully!");
      onRefresh();
    } catch (e) {
      console.error(e);
    } finally {
      setAttendanceLoading(false);
    }
  };

  return (
    <div className="space-y-8 text-slate-100">
      {/* Tab Navigation */}
      <div className="flex gap-2 border-b border-white/10 pb-0.5">
        <button
          onClick={() => setActiveTab("submissions")}
          className={`py-3 px-6 font-bold text-sm border-b-2 transition-all cursor-pointer ${
            activeTab === "submissions" 
              ? "border-blue-400 text-blue-400 font-extrabold" 
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          Student Submissions
        </button>
        <button
          onClick={() => setActiveTab("assignments")}
          className={`py-3 px-6 font-bold text-sm border-b-2 transition-all cursor-pointer ${
            activeTab === "assignments" 
              ? "border-blue-400 text-blue-400 font-extrabold" 
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          Manage Homeworks
        </button>
        <button
          onClick={() => setActiveTab("attendance")}
          className={`py-3 px-6 font-bold text-sm border-b-2 transition-all cursor-pointer ${
            activeTab === "attendance" 
              ? "border-blue-400 text-blue-400 font-extrabold" 
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          Attendance Section
        </button>
      </div>

      {/* SUBMISSIONS TAB */}
      {activeTab === "submissions" && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="glass-panel rounded-2xl p-5 flex flex-col md:flex-row gap-4 items-center justify-between border border-white/5">
            <div className="flex flex-1 flex-col sm:flex-row gap-3 w-full">
              {/* Search */}
              <div className="relative rounded-xl flex-1">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Search className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  placeholder="Search student or homework title..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 glass-input rounded-xl text-sm"
                />
              </div>

              {/* Class Filter */}
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="pl-3 pr-10 py-2.5 text-sm glass-select rounded-xl font-semibold transition-all"
              >
                <option value="all">All Classes</option>
                {classes.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>

              {/* Subject Filter */}
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="pl-3 pr-10 py-2.5 text-sm glass-select rounded-xl font-semibold transition-all"
              >
                <option value="all">All Subjects</option>
                {subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
              </select>
            </div>

            <button
              onClick={handleBulkExportSubmissions}
              className="flex items-center gap-1.5 py-2.5 px-4 border border-white/10 rounded-xl text-xs font-bold text-slate-200 hover:text-white hover:bg-white/10 glass-panel-interactive shadow-xs shrink-0 w-full md:w-auto cursor-pointer"
            >
              <Download className="w-4 h-4" /> Export Report (CSV)
            </button>
          </div>

          {/* Submissions List Grid */}
          <div className="glass-card rounded-2xl overflow-hidden border border-white/10">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <h3 className="font-bold text-white text-base font-display">Active Submissions ({filteredSubmissions.length})</h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white/5 border-b border-white/5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-6">Student</th>
                    <th className="py-3.5 px-6">Homework Title</th>
                    <th className="py-3.5 px-6">Class / Subject</th>
                    <th className="py-3.5 px-6">Submitted Date</th>
                    <th className="py-3.5 px-6">Status</th>
                    <th className="py-3.5 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs font-semibold text-slate-300">
                  {filteredSubmissions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500">
                        No submissions matching search criteria found.
                      </td>
                    </tr>
                  ) : (
                    filteredSubmissions.map((sub) => (
                      <tr key={sub.id} className="hover:bg-white/5 transition-colors">
                        <td className="py-4 px-6 font-bold text-white">{sub.studentName}</td>
                        <td className="py-4 px-6 font-bold text-slate-200">{sub.assignmentTitle}</td>
                        <td className="py-4 px-6">
                          <span className="block font-bold text-slate-200">{sub.className}</span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">{sub.subjectName}</span>
                        </td>
                        <td className="py-4 px-6 text-slate-400">
                          {sub.submittedAt ? new Date(sub.submittedAt).toLocaleString() : <span className="text-slate-500">-</span>}
                        </td>
                        <td className="py-4 px-6">
                          {sub.status === SubmissionStatus.GRADED ? (
                            <div className="flex flex-col gap-1 items-start">
                              <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
                                Graded: {sub.marks}/100
                              </span>
                              {sub.impression && (
                                <span className="text-[9px] text-blue-300 font-bold bg-blue-500/10 px-1.5 py-0.5 rounded border border-blue-500/20 max-w-[120px] truncate block">
                                  {sub.impression}
                                </span>
                              )}
                            </div>
                          ) : sub.status === SubmissionStatus.SUBMITTED ? (
                            <span className="bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
                              Needs Grading
                            </span>
                          ) : sub.status === SubmissionStatus.OVERDUE ? (
                            <span className="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
                              Overdue
                            </span>
                          ) : (
                            <span className="bg-white/5 border border-white/10 text-slate-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
                              Pending
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => {
                              setSelectedSubmId(sub.id);
                              setGradeMarks(sub.marks !== undefined ? sub.marks : 100);
                              setGradeFeedback(sub.feedback || "");
                              setGradeImpression(sub.impression || "");
                            }}
                            disabled={sub.status === SubmissionStatus.PENDING || sub.status === SubmissionStatus.OVERDUE}
                            className="py-1.5 px-3 border border-blue-500/30 rounded-lg text-[11px] font-bold text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 cursor-pointer transition-colors disabled:opacity-40"
                          >
                            Grade Solution
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ASSIGNMENTS TAB */}
      {activeTab === "assignments" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center glass-panel p-5 rounded-2xl border border-white/5">
            <div>
              <h3 className="font-bold text-white text-base font-display">Active Class Assignments</h3>
              <p className="text-xs text-slate-400">Manage, edit, or publish new classroom homework worksheets</p>
            </div>
            <button
              onClick={() => {
                setAssignClassId(classes[0]?.id || "");
                setAssignSubjId(subjects[0]?.id || "");
                setShowCreateModal(true);
              }}
              className="flex items-center gap-1.5 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 shadow-md transition-colors cursor-pointer"
            >
              <Plus className="w-4.5 h-4.5" /> Create Homework
            </button>
          </div>

          {/* Assignments Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {teacherAssignments.length === 0 ? (
              <div className="col-span-full glass-panel border border-dashed rounded-2xl p-12 text-center text-slate-400 border-white/10">
                You haven't posted any classroom homework assignments yet.
              </div>
            ) : (
              teacherAssignments.map(assign => (
                <div key={assign.id} className="glass-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] uppercase font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-md border border-blue-500/20">
                        {assign.subjectName}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400">
                        {assign.className}
                      </span>
                    </div>

                    <h4 className="font-bold text-white text-base line-clamp-1 font-display">{assign.title}</h4>
                    <p className="text-xs text-slate-400 line-clamp-3">{assign.description}</p>
                  </div>

                  <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" /> Due: {new Date(assign.dueDate).toLocaleDateString()}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleDeleteAssignment(assign.id)}
                        className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                        title="Delete Homework"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ATTENDANCE TAB */}
      {activeTab === "attendance" && (
        <div className="glass-card rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row gap-4 items-end pb-5 border-b border-white/5 justify-between font-sans">
            <div className="flex flex-col sm:flex-row gap-4 flex-1">
              {/* Class selector */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Class Name</label>
                <select
                  value={attendanceClassId}
                  onChange={(e) => setAttendanceClassId(e.target.value)}
                  className="pl-3 pr-10 py-2 text-sm glass-select rounded-xl font-semibold transition-all"
                >
                  {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              {/* Date */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Academic Date</label>
                <input
                  type="date"
                  value={attendanceDate}
                  onChange={(e) => setAttendanceDate(e.target.value)}
                  className="pl-3 pr-4 py-2 text-sm glass-select rounded-xl font-semibold transition-all"
                />
              </div>
            </div>

            <button
              onClick={handleAttendanceSearch}
              className="py-2.5 px-5 bg-white/5 border border-white/5 rounded-xl text-xs font-bold text-slate-200 hover:text-white hover:bg-white/10 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" /> Load Student Sheet
            </button>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-bold text-white">Class Roll Call Sheet</h4>
            <div className="space-y-2 max-w-2xl">
              {/* Load student list */}
              {attendanceLoading ? (
                <p className="text-xs text-slate-400">Retrieving academic student data...</p>
              ) : (
                /* Filter student class map */
                students.filter(st => st.classId === attendanceClassId).map(st => {
                  const currentStatus = attendanceRecords[st.id] || "present";
                  return (
                    <div key={st.id} className="p-3.5 rounded-xl border border-white/5 flex items-center justify-between bg-white/5">
                      <span className="text-xs font-bold text-white">{st.name}</span>
                      <div className="flex gap-1">
                        {["present", "absent", "late", "excused"].map(stOption => (
                          <button
                            key={stOption}
                            onClick={() => handleAttendanceChange(st.id, stOption as any)}
                            className={`py-1.5 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border cursor-pointer ${
                              currentStatus === stOption
                                ? stOption === "present"
                                  ? "bg-emerald-600 border-emerald-600 text-white"
                                  : stOption === "absent"
                                    ? "bg-rose-600 border-rose-600 text-white"
                                    : stOption === "late"
                                      ? "bg-amber-500 border-amber-500 text-white"
                                      : "bg-blue-600 border-blue-600 text-white"
                                : "bg-white/5 border-white/5 text-slate-300 hover:bg-white/10"
                            }`}
                          >
                            {stOption}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex justify-end pt-4 border-t border-white/5 max-w-2xl">
              <button
                onClick={handleSaveAttendance}
                className="py-2.5 px-6 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 shadow-md transition-all cursor-pointer"
              >
                Save Attendance Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE HOMEWORK MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-sm flex justify-center items-center p-4">
          <div className="glass-card rounded-2xl max-w-lg w-full p-6 relative border border-white/10 text-slate-100">
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute top-4 right-4 p-1 rounded-full hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white mb-4 font-display">Create New Homework Worksheet</h3>
            
            <form onSubmit={handleCreateAssignment} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Homework Title</label>
                <input
                  type="text"
                  required
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  placeholder="e.g. Calculus Derivatives Worksheet"
                  className="w-full glass-input rounded-xl p-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Target Class</label>
                  <select
                    value={assignClassId}
                    onChange={(e) => setAssignClassId(e.target.value)}
                    className="w-full glass-select rounded-xl p-2.5 text-sm"
                  >
                    {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Subject</label>
                  <select
                    value={assignSubjId}
                    onChange={(e) => setAssignSubjId(e.target.value)}
                    className="w-full glass-select rounded-xl p-2.5 text-sm"
                  >
                    {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Due Date</label>
                  <input
                    type="datetime-local"
                    required
                    value={assignDueDate}
                    onChange={(e) => setAssignDueDate(e.target.value)}
                    className="w-full glass-select rounded-xl p-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Total Marks</label>
                  <input
                    type="number"
                    required
                    value={assignMarks}
                    onChange={(e) => setAssignMarks(Number(e.target.value))}
                    className="w-full glass-input rounded-xl p-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Instructions & Guidelines</label>
                <textarea
                  rows={3}
                  value={assignDesc}
                  onChange={(e) => setAssignDesc(e.target.value)}
                  placeholder="Provide brief outline on core equations, rubrics, formatting guidelines..."
                  className="w-full glass-input rounded-xl p-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Teacher Helper Note (Hints)</label>
                <input
                  type="text"
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  placeholder="e.g. Try factoring the constants before substituting formulas!"
                  className="w-full glass-input rounded-xl p-2.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={assignLoading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-blue-500/20 transition-all border border-blue-400/20 cursor-pointer"
              >
                {assignLoading ? "Publishing Assignment..." : "Publish Homework Worksheet"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* GRADING DRAWER MODAL */}
      {selectedSubmId && activeGradingSubm && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-sm flex justify-end items-stretch">
          <div className="glass-card max-w-xl w-full p-6 flex flex-col justify-between overflow-y-auto border-l border-white/10 text-slate-100">
            <div className="space-y-6">
              <div className="flex justify-between items-center pb-4 border-b border-white/5">
                <div>
                  <h3 className="text-lg font-bold text-white font-display">Review Student Work</h3>
                  <p className="text-xs text-slate-400 font-medium">Review, trigger Lovable AI, and submit marks</p>
                </div>
                <button
                  onClick={() => setSelectedSubmId(null)}
                  className="p-1 rounded-full hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Submission metadata */}
              <div className="space-y-1 bg-white/5 p-4 rounded-xl border border-white/5">
                <span className="text-[10px] uppercase font-bold text-slate-400">Homework Details</span>
                <h4 className="text-sm font-bold text-white">{activeGradingSubm.assignmentTitle}</h4>
                <div className="flex gap-4 text-xs font-semibold text-slate-400 mt-1">
                  <span>Student: <b className="text-slate-200">{activeGradingSubm.studentName}</b></span>
                  <span>Class: {activeGradingSubm.className}</span>
                </div>
              </div>

              {/* Student files / attachment downloads */}
              {activeGradingSubm.files && activeGradingSubm.files.length > 0 ? (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-400 block">Submitted Solution Files:</span>
                  {activeGradingSubm.files.map((file, i) => (
                    <a
                      key={i}
                      href={file.url}
                      download
                      className="p-2.5 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 rounded-xl flex items-center justify-between text-xs transition-colors text-blue-300"
                    >
                      <span className="font-bold flex items-center gap-1.5">
                        <FileCheck className="w-4.5 h-4.5 text-blue-400 shrink-0" />
                        {file.name}
                      </span>
                      <span className="text-[10px] text-blue-400 underline font-bold">Download File</span>
                    </a>
                  ))}
                </div>
              ) : (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-300 font-medium flex items-center gap-1.5">
                  <AlertOctagon className="w-4.5 h-4.5 text-red-400 shrink-0" />
                  <span>The student has not uploaded any solution file attachment.</span>
                </div>
              )}

              {/* Student comments */}
              {activeGradingSubm.comments && (
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-400">Student Comments:</span>
                  <div className="p-3 bg-white/5 rounded-xl border border-white/5 text-xs font-medium text-slate-300 leading-relaxed italic">
                    "{activeGradingSubm.comments}"
                  </div>
                </div>
              )}

              {/* Lovable AI Assistance Section */}
              <div className="p-5 bg-gradient-to-tr from-indigo-500/10 via-blue-500/10 to-transparent border border-indigo-500/20 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-indigo-300">
                    <Sparkles className="w-4.5 h-4.5 animate-pulse" />
                    <span className="text-xs font-bold uppercase tracking-wider">Lovable AI Assistant</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleTriggerAIAnalysis}
                    disabled={aiLoading}
                    className="py-1 px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {aiLoading ? "Analysing solution..." : "Run AI Analysis"}
                  </button>
                </div>

                {activeGradingSubm.aiSuggestedMarks !== undefined ? (
                  <div className="space-y-3.5 text-xs text-slate-400 font-semibold">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-2.5 bg-white/5 rounded-xl border border-white/5">
                        <span className="text-[9px] uppercase font-bold text-indigo-400 block">AI Suggested Grade</span>
                        <h5 className="text-base font-extrabold text-indigo-300 mt-0.5">{activeGradingSubm.aiSuggestedMarks} / 100</h5>
                      </div>

                      <div className="p-2.5 bg-white/5 rounded-xl border border-white/5">
                        <span className="text-[9px] uppercase font-bold text-indigo-400 block">Plagiarism / Duplicate Check</span>
                        <h5 className="text-base font-extrabold text-indigo-300 mt-0.5">{activeGradingSubm.plagiarismScore}% match</h5>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[9px] uppercase font-bold text-indigo-400 block">Composition & grammar proofread</span>
                      <p className="text-slate-300 bg-white/5 p-2.5 rounded-lg border border-white/5 leading-relaxed text-[11px]">
                        {activeGradingSubm.aiGrammarCheck}
                      </p>
                    </div>

                    {activeGradingSubm.aiFeedback && (
                      <div className="space-y-1">
                        <span className="text-[9px] uppercase font-bold text-indigo-400 block">Suggested draft feedback</span>
                        <p className="text-slate-300 bg-white/5 p-2.5 rounded-lg border border-white/5 leading-relaxed text-[11px]">
                          {activeGradingSubm.aiFeedback}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 font-medium leading-normal">
                    Click the "Run AI Analysis" button to trigger a deep semantic grammar analysis, suggested grading scale, missing files alert, and plagiarism evaluation.
                  </p>
                )}
              </div>

              {/* Form Input for grades */}
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4 items-center">
                  <label className="col-span-2 text-xs font-bold text-slate-400 uppercase tracking-wider">Award Grade Marks (0-100)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={gradeMarks}
                    onChange={(e) => setGradeMarks(Number(e.target.value))}
                    className="w-full glass-input rounded-xl p-2.5 text-center text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Impression Selection */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Teacher's Impression</label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "Excellent Work! 🌟",
                      "Outstanding Creativity! 🎨",
                      "Strong Understanding! 🎯",
                      "Good Effort, Keep It Up! 👍",
                      "Needs Minor Improvements 📈",
                      "Incomplete, Needs Revision 📝"
                    ].map((imp) => (
                      <button
                        key={imp}
                        type="button"
                        onClick={() => setGradeImpression(imp)}
                        className={`py-1 px-2.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                          gradeImpression === imp
                            ? "bg-blue-500/20 text-blue-300 border-blue-500/50"
                            : "bg-white/5 text-slate-400 border-white/5 hover:bg-white/10 hover:text-slate-200"
                        }`}
                      >
                        {imp}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={gradeImpression}
                    onChange={(e) => setGradeImpression(e.target.value)}
                    placeholder="Or type a custom brief impression..."
                    className="w-full glass-input rounded-xl p-2.5 text-xs font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Constructive Teacher Feedback</label>
                  <textarea
                    rows={3}
                    value={gradeFeedback}
                    onChange={(e) => setGradeFeedback(e.target.value)}
                    placeholder="Provide constructive review notes, corrections..."
                    className="w-full glass-input rounded-xl p-2.5 text-xs font-medium"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-white/5 pt-4 mt-6">
              <button
                type="button"
                onClick={() => handleGradeSubmission("reject")}
                disabled={gradeLoading}
                className="py-2.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Reject submission
              </button>
              <button
                type="button"
                onClick={() => handleGradeSubmission("grade")}
                disabled={gradeLoading}
                className="py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-1 cursor-pointer border border-blue-400/20"
              >
                Approve & Save Grade
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
