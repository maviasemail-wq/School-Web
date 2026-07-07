import React, { useState } from "react";
import { User, Assignment, Submission, SubmissionStatus, Subject, ClassRoom } from "../types";
import { api } from "../api";
import { 
  BookOpen, Calendar, Clock, CheckCircle2, AlertTriangle, 
  FileUp, Paperclip, ChevronRight, Send, 
  Award, Sparkles, Check, Plus, X
} from "lucide-react";

interface StudentDashboardProps {
  user: User;
  assignments: Assignment[];
  submissions: Submission[];
  subjects: Subject[];
  classes: ClassRoom[];
  teachers: User[];
  onRefresh: () => void;
}

export default function StudentDashboard({ user, assignments, submissions, subjects, classes, teachers, onRefresh }: StudentDashboardProps) {
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(null);
  const [comments, setComments] = useState("");
  const [uploadFiles, setUploadFiles] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Direct Homework Upload Modal States
  const [showCustomSubmitModal, setShowCustomSubmitModal] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customSubject, setCustomSubject] = useState("");
  const [customTeacherId, setCustomTeacherId] = useState("");
  const [customComments, setCustomComments] = useState("");
  const [customUploadFiles, setCustomUploadFiles] = useState<any[]>([]);
  const [customSubmitting, setCustomSubmitting] = useState(false);
  const [customError, setCustomError] = useState("");
  const [customSuccess, setCustomSuccess] = useState("");

  const studentSubmissions = submissions.filter(s => s.studentId === user.id);
  const activeSubmission = studentSubmissions.find(s => s.id === selectedSubmissionId);
  const activeAssignment = activeSubmission 
    ? assignments.find(a => a.id === activeSubmission.assignmentId) 
    : null;

  // Stats calculation
  const pendingSubmissions = studentSubmissions.filter(s => s.status === SubmissionStatus.PENDING);
  const completedSubmissions = studentSubmissions.filter(s => s.status === SubmissionStatus.GRADED);
  const overdueSubmissions = studentSubmissions.filter(s => s.status === SubmissionStatus.OVERDUE);

  // File drag & drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    setError("");

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await uploadFileHandler(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError("");
    if (e.target.files && e.target.files[0]) {
      await uploadFileHandler(e.target.files[0]);
    }
  };

  const uploadFileHandler = async (file: File) => {
    // Check 25 MB limits
    const maxSize = 25 * 1024 * 1024; // 25 MB
    if (file.size > maxSize) {
      setError(`File size exceeds 25 MB. Limit: 25 MB. Selected: ${(file.size / (1024 * 1024)).toFixed(1)} MB`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.uploadFile(file);
      setUploadFiles(prev => [...prev, res]);
    } catch (e: any) {
      setError("File upload failed. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveFile = (idx: number) => {
    setUploadFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmitHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubmissionId) return;

    if (uploadFiles.length === 0) {
      setError("Please upload at least one submission file.");
      return;
    }

    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      await api.submitHomework(selectedSubmissionId, {
        studentId: user.id,
        studentName: user.name,
        files: uploadFiles,
        comments
      });
      setSuccess("Your homework has been successfully submitted!");
      onRefresh();
      
      // Auto trigger AI evaluation on submit for richer testing experience!
      try {
        await api.runAIAnalysis(selectedSubmissionId, {
          studentComments: comments,
          submittedText: "We solved the mathematics worksheet on roots of equations by factorizing and verified with discriminant."
        });
        onRefresh();
      } catch (aiErr) {
        console.error("Auto AI Analysis failed background run", aiErr);
      }
    } catch (err: any) {
      setError(err.message || "Failed to submit homework.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenSubmission = (sub: Submission) => {
    setSelectedSubmissionId(sub.id);
    setComments(sub.comments || "");
    setUploadFiles(sub.files || []);
    setError("");
    setSuccess("");
  };

  const handleCustomFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomError("");
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const maxSize = 25 * 1024 * 1024;
      if (file.size > maxSize) {
        setCustomError(`File size exceeds 25 MB. Selected: ${(file.size / (1024 * 1024)).toFixed(1)} MB`);
        return;
      }
      setCustomSubmitting(true);
      try {
        const res = await api.uploadFile(file);
        setCustomUploadFiles(prev => [...prev, res]);
      } catch (err) {
        setCustomError("Upload failed.");
      } finally {
        setCustomSubmitting(false);
      }
    }
  };

  const handleRemoveCustomFile = (idx: number) => {
    setCustomUploadFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const handleCustomSubmitHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle || !customSubject || !customTeacherId) {
      setCustomError("Please fill out Title, Subject, and Grader Teacher.");
      return;
    }
    if (customUploadFiles.length === 0) {
      setCustomError("Please upload at least one homework file.");
      return;
    }

    setCustomSubmitting(true);
    setCustomError("");
    setCustomSuccess("");

    try {
      const selectedTeacher = teachers.find(t => t.id === customTeacherId);
      const studentClass = classes.find(c => c.id === user.classId)?.name || "Unassigned Class";

      await api.submitGeneralHomework({
        studentId: user.id,
        studentName: user.name,
        className: studentClass,
        title: customTitle,
        subjectName: customSubject,
        teacherId: customTeacherId,
        teacherName: selectedTeacher?.name,
        files: customUploadFiles,
        comments: customComments
      });

      setCustomSuccess("Homework uploaded and submitted successfully!");
      setTimeout(() => {
        setCustomTitle("");
        setCustomSubject("");
        setCustomTeacherId("");
        setCustomComments("");
        setCustomUploadFiles([]);
        setShowCustomSubmitModal(false);
        setCustomSuccess("");
      }, 1500);

      onRefresh();
    } catch (err: any) {
      setCustomError(err.message || "Failed to submit homework.");
    } finally {
      setCustomSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 text-slate-100">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="glass-panel p-5 rounded-2xl flex items-center gap-4 relative overflow-hidden">
          <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-2xl font-bold text-white font-display">{pendingSubmissions.length}</h4>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pending Homework</p>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl flex items-center gap-4 relative overflow-hidden">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-2xl font-bold text-white font-display">{completedSubmissions.length}</h4>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Graded Homework</p>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl flex items-center gap-4 relative overflow-hidden">
          <div className="p-3 bg-rose-500/10 text-rose-400 rounded-xl border border-rose-500/20">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-2xl font-bold text-white font-display">{overdueSubmissions.length}</h4>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Overdue Homework</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Homework list */}
        <div className="lg:col-span-5 glass-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-blue-500/15 text-blue-400 rounded-xl border border-blue-500/20">
                <BookOpen className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white font-display">Assigned Homework</h3>
            </div>
            <button
              onClick={() => setShowCustomSubmitModal(true)}
              className="flex items-center gap-1.5 py-1.5 px-3 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 rounded-xl text-[11px] font-bold text-blue-400 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Direct Upload
            </button>
          </div>

          <div className="space-y-3">
            {studentSubmissions.map((sub) => {
              const isActive = sub.id === selectedSubmissionId;
              const isGraded = sub.status === SubmissionStatus.GRADED;
              const isOverdue = sub.status === SubmissionStatus.OVERDUE;
              const isSubmitted = sub.status === SubmissionStatus.SUBMITTED;

              return (
                <div
                  key={sub.id}
                  onClick={() => handleOpenSubmission(sub)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                    isActive 
                      ? "border-blue-500 bg-blue-500/15 shadow-sm" 
                      : "border-white/5 hover:border-white/10 hover:bg-white/5 bg-white/5"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] uppercase tracking-wider font-bold text-blue-400">
                      {sub.subjectName}
                    </span>
                    <h4 className="text-sm font-bold text-slate-100 truncate mt-0.5">
                      {sub.assignmentTitle}
                    </h4>
                    <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1 mt-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" /> Due: {new Date(sub.dueDate).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="ml-4 shrink-0 flex items-center gap-2">
                    {isGraded ? (
                      <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {sub.marks}/100
                      </span>
                    ) : isOverdue ? (
                      <span className="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        Overdue
                      </span>
                    ) : isSubmitted ? (
                      <span className="bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        Submitted
                      </span>
                    ) : (
                      <span className="bg-white/5 border border-white/10 text-slate-300 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        To Do
                      </span>
                    )}
                    <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${isActive ? "translate-x-1" : ""}`} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Detailed Pane */}
        <div className="lg:col-span-7">
          {activeSubmission ? (
            <div className="glass-card rounded-2xl p-6 space-y-6">
              {/* Header Details */}
              <div className="pb-5 border-b border-white/5">
                <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                  {activeSubmission.subjectName}
                </span>
                <h3 className="text-xl font-bold text-white mt-1 font-display">
                  {activeSubmission.assignmentTitle}
                </h3>
                <div className="flex flex-wrap gap-4 mt-3 text-xs font-medium text-slate-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4 text-slate-500" /> Due: {new Date(activeSubmission.dueDate).toLocaleString()}
                  </span>
                  {activeAssignment && (
                    <span className="flex items-center gap-1">
                      <Award className="w-4 h-4 text-slate-500" /> Max Score: {activeAssignment.totalMarks} Marks
                    </span>
                  )}
                </div>
              </div>

              {/* Assignment guidelines / desc */}
              {activeAssignment && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Guidelines</h4>
                  <div className="p-4 bg-white/5 border border-white/5 rounded-xl text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {activeAssignment.description}
                  </div>

                  {activeAssignment.teacherNotes && (
                    <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl text-sm text-amber-200">
                      <span className="font-bold text-amber-400 text-xs block uppercase tracking-wider mb-1">Teacher's Note</span>
                      {activeAssignment.teacherNotes}
                    </div>
                  )}

                  {/* Guideline files */}
                  {activeAssignment.files && activeAssignment.files.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-slate-400">Resource files:</span>
                      {activeAssignment.files.map((f, i) => (
                        <a
                          key={i}
                          href={f.url}
                          download
                          className="flex items-center justify-between p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl hover:bg-blue-500/20 transition-all text-blue-300"
                        >
                          <span className="text-xs font-bold flex items-center gap-2">
                            <Paperclip className="w-4 h-4 text-blue-400 shrink-0" />
                            {f.name} ({(f.size / (1024 * 1024)).toFixed(2)} MB)
                          </span>
                          <span className="text-[10px] font-bold text-blue-400 hover:underline">Download</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Submission Box */}
              {activeSubmission.status !== SubmissionStatus.GRADED ? (
                <div className="border-t border-white/5 pt-5 space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Submit Homework Solution</h4>
                  
                  {error && (
                    <div className="bg-red-500/10 border-l-4 border-red-500 p-3.5 rounded-r-xl text-xs text-red-200 font-semibold border border-white/5">
                      {error}
                    </div>
                  )}

                  {success && (
                    <div className="bg-emerald-500/10 border-l-4 border-emerald-500 p-3.5 rounded-r-xl text-xs text-emerald-200 font-semibold border border-white/5">
                      {success}
                    </div>
                  )}

                  <form onSubmit={handleSubmitHomework} className="space-y-4">
                    {/* File Dropzone */}
                    <div
                      onDragEnter={handleDrag}
                      onDragOver={handleDrag}
                      onDragLeave={handleDrag}
                      onDrop={handleDrop}
                      className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-all ${
                        dragActive 
                          ? "border-blue-500 bg-blue-500/10" 
                          : "border-white/10 bg-white/5 hover:bg-white/10"
                      }`}
                    >
                      <input
                        type="file"
                        id="homework-file-upload"
                        className="hidden"
                        onChange={handleFileChange}
                        accept=".pdf,.docx,.pptx,.xlsx,.zip,.jpg,.jpeg,.png"
                      />
                      <label htmlFor="homework-file-upload" className="cursor-pointer block">
                        <FileUp className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                        <span className="text-xs font-bold text-slate-200 block">
                          Drag and drop or click to choose file
                        </span>
                        <span className="text-[10px] text-slate-500 block mt-1">
                          Accepts PDF, DOCX, XLSX, ZIP, PNG, JPG (Max 25 MB)
                        </span>
                      </label>
                    </div>

                    {/* Uploaded lists */}
                    {uploadFiles.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-xs font-semibold text-slate-400">Selected solution files:</span>
                        {uploadFiles.map((f, i) => (
                          <div key={i} className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-between">
                            <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5 truncate">
                              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                              {f.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveFile(i)}
                              className="text-xs text-rose-400 font-bold hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Comments */}
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                        Comments / Questions for Teacher
                      </label>
                      <textarea
                        rows={3}
                        value={comments}
                        onChange={(e) => setComments(e.target.value)}
                        placeholder="Add some notes, or describe your approach..."
                        className="w-full glass-input rounded-xl p-3 text-sm"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-500/20 border border-blue-400/20 text-sm font-semibold transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {submitting ? "Uploading file & submitting..." : (
                        <span className="flex items-center gap-1.5">
                          <Send className="w-4 h-4" /> Submit Homework Solution
                        </span>
                      )}
                    </button>
                  </form>
                </div>
              ) : (
                /* Graded state details */
                <div className="border-t border-white/5 pt-5 space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded-xl border border-white/5 bg-white/5 flex flex-col justify-center items-center text-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Student Score</span>
                      <h4 className="text-3xl font-extrabold text-blue-400 mt-1 font-display">{activeSubmission.marks} / 100</h4>
                      <span className="text-[10px] font-semibold text-slate-500 mt-1">Graded successfully</span>
                    </div>

                    <div className="p-4 rounded-xl border border-white/5 bg-white/5 flex flex-col justify-center items-center text-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Teacher's Impression</span>
                      <div className="mt-3 px-3 py-1.5 bg-blue-500/15 border border-blue-500/20 text-blue-300 text-xs font-bold rounded-lg truncate w-full max-w-full text-center">
                        {activeSubmission.impression || "Good Effort! 👍"}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-white/5 bg-white/5 flex flex-col justify-center items-center text-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Teacher Feedback</span>
                      <p className="text-xs text-slate-300 font-semibold mt-2.5 leading-relaxed">
                        "{activeSubmission.feedback || "Good job! Keep it up."}"
                      </p>
                    </div>
                  </div>

                  {/* Lovable AI Evaluation card */}
                  {(activeSubmission.aiGrammarCheck || activeSubmission.aiSuggestedMarks) && (
                    <div className="p-5 bg-gradient-to-tr from-indigo-500/10 via-blue-500/10 to-transparent border border-indigo-500/20 rounded-2xl relative overflow-hidden text-slate-300">
                      <div className="absolute top-0 right-0 p-3 text-indigo-400 animate-pulse">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      
                      <div className="flex items-center gap-2 mb-4">
                        <Sparkles className="w-4 h-4 text-indigo-400" />
                        <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider">Lovable AI Grading Assessment</span>
                      </div>

                      <div className="space-y-4 text-xs font-semibold text-slate-400">
                        {activeSubmission.aiSummary && (
                          <div className="space-y-1">
                            <span className="text-[10px] font-extrabold text-indigo-400 uppercase tracking-wider">Content Summary</span>
                            <p className="text-slate-200 bg-white/5 p-2.5 rounded-lg border border-white/5">{activeSubmission.aiSummary}</p>
                          </div>
                        )}

                        {activeSubmission.aiGrammarCheck && (
                          <div className="space-y-1">
                            <span className="text-[10px] font-extrabold text-indigo-400 uppercase tracking-wider">Spelling & Quality Verification</span>
                            <p className="text-slate-200 bg-white/5 p-2.5 rounded-lg border border-white/5">{activeSubmission.aiGrammarCheck}</p>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-4 pt-2">
                          {activeSubmission.aiSuggestedMarks !== undefined && (
                            <div className="p-2.5 bg-white/5 border border-white/5 rounded-xl">
                              <span className="text-[9px] uppercase font-bold text-indigo-400">Suggested AI score</span>
                              <h5 className="text-base font-extrabold text-indigo-300 mt-0.5">{activeSubmission.aiSuggestedMarks}%</h5>
                            </div>
                          )}

                          {activeSubmission.plagiarismScore !== undefined && (
                            <div className="p-2.5 bg-white/5 border border-white/5 rounded-xl">
                              <span className="text-[9px] uppercase font-bold text-indigo-400">Uniqueness Index</span>
                              <h5 className="text-base font-extrabold text-emerald-400 mt-0.5">{(100 - activeSubmission.plagiarismScore)}% clean</h5>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="glass-panel border border-dashed border-white/10 rounded-2xl p-12 text-center text-slate-400">
              <BookOpen className="w-12 h-12 text-slate-500 mx-auto mb-3" />
              <h4 className="font-bold text-slate-300">No homework selected</h4>
              <p className="text-xs text-slate-500 mt-1">Select an active homework assignment from the left list to view details and submit solution.</p>
            </div>
          )}
        </div>
      </div>

      {/* DIRECT UPLOAD MODAL */}
      {showCustomSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="w-full max-w-lg glass-panel rounded-2xl border border-white/10 p-6 space-y-5 shadow-2xl relative">
            <button
              onClick={() => {
                setShowCustomSubmitModal(false);
                setCustomError("");
                setCustomSuccess("");
              }}
              className="absolute top-4 right-4 p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer animate-none"
            >
              <X className="w-4.5 h-4.5" />
            </button>

            <div className="flex items-center gap-2 pb-3 border-b border-white/5">
              <FileUp className="w-5 h-5 text-blue-400" />
              <h3 className="text-base font-extrabold text-white font-display">Direct Homework Upload</h3>
            </div>

            {customError && (
              <div className="bg-rose-500/10 border-l-4 border-rose-500 p-3.5 rounded-r-xl text-xs text-rose-200 font-semibold border border-white/5">
                {customError}
              </div>
            )}

            {customSuccess && (
              <div className="bg-emerald-500/10 border-l-4 border-emerald-500 p-3.5 rounded-r-xl text-xs text-emerald-200 font-semibold border border-white/5">
                {customSuccess}
              </div>
            )}

            <form onSubmit={handleCustomSubmitHomework} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-4 text-left">
                {/* Title */}
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-400 uppercase tracking-wider">
                    Homework / Solution Title
                  </label>
                  <input
                    type="text"
                    required
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="e.g. Science Fair Project, Homework 3 Extra"
                    className="w-full py-2 px-3 text-xs glass-input rounded-xl text-white"
                  />
                </div>

                {/* Subject & Teacher row */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block font-bold text-slate-400 uppercase tracking-wider">
                      Subject Area
                    </label>
                    <select
                      required
                      value={customSubject}
                      onChange={(e) => setCustomSubject(e.target.value)}
                      className="w-full py-2 px-3 text-xs glass-select rounded-xl font-semibold transition-all text-white bg-slate-900"
                    >
                      <option value="">Select Subject</option>
                      {subjects.map(s => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block font-bold text-slate-400 uppercase tracking-wider">
                      Assign to Teacher
                    </label>
                    <select
                      required
                      value={customTeacherId}
                      onChange={(e) => setCustomTeacherId(e.target.value)}
                      className="w-full py-2 px-3 text-xs glass-select rounded-xl font-semibold transition-all text-white bg-slate-900"
                    >
                      <option value="">Select Teacher</option>
                      {teachers.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* File Dropzone */}
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-400 uppercase tracking-wider">
                    Attach Solutions
                  </label>
                  <div className="border border-dashed border-white/10 hover:border-blue-500/40 hover:bg-white/5 transition-all rounded-xl p-4 text-center relative cursor-pointer">
                    <input
                      type="file"
                      id="custom-homework-file"
                      className="hidden"
                      onChange={handleCustomFileChange}
                      accept=".pdf,.docx,.pptx,.xlsx,.zip,.jpg,.jpeg,.png"
                    />
                    <label htmlFor="custom-homework-file" className="cursor-pointer block">
                      <FileUp className="w-7 h-7 text-slate-400 mx-auto mb-1.5" />
                      <span className="font-semibold text-slate-200 block text-[11px]">
                        Click to select solution file
                      </span>
                      <span className="text-[9px] text-slate-500 block mt-0.5">
                        PDF, DOCX, XLSX, ZIP, PNG, JPG (Max 25 MB)
                      </span>
                    </label>
                  </div>
                </div>

                {/* Uploaded List */}
                {customUploadFiles.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="font-bold text-slate-400 uppercase tracking-wider block">Uploaded solution files:</span>
                    <div className="space-y-1.5 max-h-24 overflow-y-auto">
                      {customUploadFiles.map((f, i) => (
                        <div key={i} className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-between">
                          <span className="font-bold text-emerald-300 flex items-center gap-1.5 truncate">
                            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            {f.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveCustomFile(i)}
                            className="text-[10px] text-rose-400 font-bold hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Comments */}
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-400 uppercase tracking-wider">
                    Comments / Questions
                  </label>
                  <textarea
                    rows={2}
                    value={customComments}
                    onChange={(e) => setCustomComments(e.target.value)}
                    placeholder="Add extra notes or describe your custom submission..."
                    className="w-full glass-input rounded-xl p-2.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCustomSubmitModal(false);
                    setCustomError("");
                    setCustomSuccess("");
                  }}
                  className="flex-1 py-2 border border-white/10 hover:bg-white/5 text-slate-300 font-bold rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={customSubmitting}
                  className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {customSubmitting ? "Uploading..." : (
                    <>
                      <Send className="w-3.5 h-3.5" /> Submit Homework
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
