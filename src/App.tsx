import React, { useState, useEffect } from "react";
import { User, UserRole, ClassRoom, Subject, Assignment, Submission, Announcement, Notification, ActivityLog } from "./types";
import { api } from "./api";
import LoginSignup from "./components/LoginSignup";
import NotificationPanel from "./components/NotificationPanel";
import CalendarComponent from "./components/CalendarComponent";
import LeaderboardComponent from "./components/LeaderboardComponent";
import ProfileSettings from "./components/ProfileSettings";
import StudentDashboard from "./components/StudentDashboard";
import TeacherDashboard from "./components/TeacherDashboard";
import AdminDashboard from "./components/AdminDashboard";
import schoolLogo from "./school_logo.jpg";

import { 
  School, Bell, LogOut, Settings, Calendar, Trophy, 
  BookOpen, ChevronDown, Home, MessageSquare, AlertCircle
} from "lucide-react";

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeNav, setActiveNav] = useState<"dashboard" | "calendar" | "leaderboard" | "settings">("dashboard");

  // Global state collections
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [teachers, setTeachers] = useState<User[]>([]);

  // Open overlays
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);

  // Load state collections
  const loadData = async () => {
    try {
      const [
        allAssigns, allSubms, allClasses, allSubjs, 
        allAnnounces, allStudents, allTeachers, allLogs
      ] = await Promise.all([
        api.getAssignments(),
        api.getSubmissions(),
        api.getClasses(),
        api.getSubjects(),
        api.getAnnouncements(),
        api.getStudents(),
        api.getTeachers(),
        api.getActivityLogs()
      ]);

      setAssignments(allAssigns);
      setSubmissions(allSubms);
      setClasses(allClasses);
      setSubjects(allSubjs);
      setAnnouncements(allAnnounces);
      setStudents(allStudents);
      setTeachers(allTeachers);
      setLogs(allLogs);

      if (currentUser) {
        const userNotifs = await api.getNotifications(currentUser.id);
        setNotifications(userNotifs);
      }
    } catch (err) {
      console.error("Failed to retrieve academic database", err);
    }
  };

  useEffect(() => {
    // Try to auto-restore active session from localStorage
    const saved = localStorage.getItem("academia_session");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setCurrentUser(parsed);
      } catch (e) {
        localStorage.removeItem("academia_session");
      }
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadData();
      // Poll notifications/updates every 10 seconds for real-time fidelity
      const timer = setInterval(() => {
        loadData();
      }, 10000);
      return () => clearInterval(timer);
    }
  }, [currentUser]);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem("academia_session", JSON.stringify(user));
    setActiveNav("dashboard");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("academia_session");
    setShowProfileDropdown(false);
    setShowNotifications(false);
  };

  const handleUpdateProfile = (updatedUser: User) => {
    setCurrentUser(updatedUser);
    localStorage.setItem("academia_session", JSON.stringify(updatedUser));
  };

  if (!currentUser) {
    return <LoginSignup onLoginSuccess={handleLoginSuccess} />;
  }

  const unreadNotifCount = notifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 flex flex-col font-sans text-slate-100 relative">
      {/* Background glass glows */}
      <div className="absolute top-10 left-10 w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-10 right-10 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-3xl pointer-events-none"></div>

      {/* Dynamic Top Navigation Bar */}
      <header className="glass-panel sticky top-0 z-40 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo */}
          <div className="flex items-center gap-3">
            <img 
              src={schoolLogo} 
              alt="Danish Schools System Logo" 
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border border-amber-400/30 shadow-sm"
            />
            <div className="flex flex-col">
              <span className="text-base sm:text-lg font-extrabold bg-gradient-to-r from-amber-200 via-white to-blue-300 bg-clip-text text-transparent tracking-tight leading-none font-display">
                Danish Schools System
              </span>
              <span className="text-[9px] text-amber-400 font-bold uppercase tracking-wider mt-0.5 leading-none">
                Centres of Excellence
              </span>
            </div>
          </div>

          {/* Right Action Widgets */}
          <div className="flex items-center gap-4 relative">
            
            {/* Announcements Flash bulletin */}
            {announcements.length > 0 && (
              <div className="hidden lg:flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 py-1.5 px-3.5 rounded-full text-xs text-blue-300 font-semibold animate-pulse">
                <AlertCircle className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Notice: "{announcements[0].title}"</span>
              </div>
            )}

            {/* In-app Notification Widget */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowProfileDropdown(false);
                }}
                className={`p-2 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition-all relative border border-white/5 ${
                  showNotifications ? "bg-white/15 text-white" : ""
                }`}
              >
                <Bell className="w-5 h-5" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 border-2 border-slate-950 rounded-full text-[10px] font-extrabold text-white flex items-center justify-center animate-bounce">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {/* Notification overlay panel */}
              {showNotifications && (
                <div className="absolute right-0 mt-3 z-50">
                  <NotificationPanel
                    notifications={notifications}
                    userId={currentUser.id}
                    onRefresh={loadData}
                  />
                </div>
              )}
            </div>

            {/* Active User Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowProfileDropdown(!showProfileDropdown);
                  setShowNotifications(false);
                }}
                className="flex items-center gap-2 p-1 rounded-full hover:bg-white/5 border border-white/5 transition-all"
              >
                <img
                  src={currentUser.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"}
                  alt={currentUser.name}
                  className="w-8 h-8 rounded-full border border-white/10 object-cover"
                />
                <span className="hidden md:block text-xs font-bold text-slate-200 pr-1">
                  {currentUser.name}
                </span>
                <ChevronDown className="w-4 h-4 text-slate-400 hidden md:block" />
              </button>

              {showProfileDropdown && (
                <div className="absolute right-0 mt-3 w-56 glass-dropdown rounded-2xl py-2.5 z-50">
                  <div className="px-4 py-2 border-b border-white/5 mb-1.5">
                    <span className="font-bold text-white text-sm block truncate">{currentUser.name}</span>
                    <span className="text-[10px] font-extrabold text-blue-400 uppercase block mt-0.5 tracking-wider">
                      {currentUser.role} Account
                    </span>
                  </div>
                  
                  <button
                    onClick={() => {
                      setActiveNav("settings");
                      setShowProfileDropdown(false);
                    }}
                    className="w-full text-left px-4 py-2 text-slate-300 hover:text-white hover:bg-white/10 text-xs font-bold transition-all flex items-center gap-2"
                  >
                    <Settings className="w-4 h-4" /> Account Settings
                  </button>

                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 text-xs font-bold transition-all flex items-center gap-2 border-t border-white/5 mt-1.5 pt-2"
                  >
                    <LogOut className="w-4 h-4" /> End Session
                  </button>
                </div>
              )}
            </div>

          </div>
        </div>
      </header>

      {/* Main Container Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex-1 py-8 flex flex-col md:flex-row gap-8">
        
        {/* Responsive Side Menu */}
        <aside className="w-full md:w-60 shrink-0">
          <nav className="space-y-2 glass-card p-4 sticky top-24 border border-white/10 rounded-2xl">
            <button
              onClick={() => setActiveNav("dashboard")}
              className={`w-full flex items-center gap-3 py-2.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeNav === "dashboard"
                  ? "bg-blue-600/80 text-white shadow-lg border border-white/10"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Home className="w-4.5 h-4.5" />
              <span>Workspace Board</span>
            </button>

            <button
              onClick={() => setActiveNav("calendar")}
              className={`w-full flex items-center gap-3 py-2.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeNav === "calendar"
                  ? "bg-blue-600/80 text-white shadow-lg border border-white/10"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Calendar className="w-4.5 h-4.5" />
              <span>Academic Calendar</span>
            </button>

            <button
              onClick={() => setActiveNav("leaderboard")}
              className={`w-full flex items-center gap-3 py-2.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeNav === "leaderboard"
                  ? "bg-blue-600/80 text-white shadow-lg border border-white/10"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Trophy className="w-4.5 h-4.5" />
              <span>Hall of Leaders</span>
            </button>

            <button
              onClick={() => setActiveNav("settings")}
              className={`w-full flex items-center gap-3 py-2.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeNav === "settings"
                  ? "bg-blue-600/80 text-white shadow-lg border border-white/10"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Settings className="w-4.5 h-4.5" />
              <span>Profile Settings</span>
            </button>
          </nav>
        </aside>

        {/* Dynamic Body Panel */}
        <main className="flex-1 min-w-0">
          {activeNav === "dashboard" && (
            <div className="space-y-6">
              {/* Header greeting card */}
              <div className="glass-card p-6 sm:p-8 rounded-2xl border border-white/12 relative overflow-hidden">
                {/* Abstract geometric glass patterns */}
                <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500 rounded-full mix-blend-overlay filter blur-3xl opacity-15 -mr-16 -mt-16" />
                
                <div className="relative z-10 max-w-xl space-y-2">
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white font-display">
                    Welcome back, {currentUser.name}!
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 font-medium leading-relaxed">
                    Access worksheets, check grades, monitor roll call, or use Lovable AI assistance directly from your personalized control dashboard.
                  </p>
                </div>
              </div>

              {/* Display Dashboard according to UserRole */}
              {currentUser.role === UserRole.STUDENT && (
                <StudentDashboard
                  user={currentUser}
                  assignments={assignments}
                  submissions={submissions}
                  subjects={subjects}
                  classes={classes}
                  teachers={teachers}
                  onRefresh={loadData}
                />
              )}

              {currentUser.role === UserRole.TEACHER && (
                <TeacherDashboard
                  user={currentUser}
                  assignments={assignments}
                  submissions={submissions}
                  classes={classes}
                  subjects={subjects}
                  students={students}
                  onRefresh={loadData}
                />
              )}

              {currentUser.role === UserRole.ADMIN && (
                <AdminDashboard
                  user={currentUser}
                  students={students}
                  teachers={teachers}
                  classes={classes}
                  subjects={subjects}
                  announcements={announcements}
                  logs={logs}
                  onRefresh={loadData}
                />
              )}
            </div>
          )}

          {activeNav === "calendar" && (
            <CalendarComponent assignments={assignments} />
          )}

          {activeNav === "leaderboard" && (
            <LeaderboardComponent students={students} submissions={submissions} />
          )}

          {activeNav === "settings" && (
            <ProfileSettings user={currentUser} onUpdateUser={handleUpdateProfile} />
          )}
        </main>

      </div>
    </div>
  );
}
