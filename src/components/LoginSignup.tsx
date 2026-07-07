import React, { useState } from "react";
import { User, UserRole } from "../types";
import { api } from "../api";
import { School, LogIn, UserPlus, Key, Mail, ShieldAlert, CheckCircle } from "lucide-react";
import schoolLogo from "../school_logo.jpg";

interface LoginSignupProps {
  onLoginSuccess: (user: User) => void;
}

export default function LoginSignup({ onLoginSuccess }: LoginSignupProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<UserRole>(UserRole.STUDENT);
  const [classId, setClassId] = useState("class-1");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (isLogin) {
        const res = await api.login(email, password);
        onLoginSuccess(res.user);
      } else {
        const res = await api.register({
          name,
          email,
          role,
          password,
          classId: role === UserRole.STUDENT ? classId : undefined,
          subjects: role === UserRole.TEACHER ? ["Mathematics"] : undefined
        });
        setSuccess("Registration successful! You can now log in.");
        setIsLogin(true);
        setEmail(email);
        setPassword(password);
      }
    } catch (err: any) {
      setError(err.message || "An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-sans text-slate-100">
      {/* Background glass glows */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="flex flex-col items-center gap-4 text-center">
          <img 
            src={schoolLogo} 
            alt="Danish Schools System Logo" 
            referrerPolicy="no-referrer"
            className="w-24 h-24 rounded-full object-cover border-2 border-amber-400/40 shadow-xl shadow-amber-400/10 animate-fade-in" 
          />
          <div className="space-y-1">
            <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-display block leading-none">
              Danish Schools <span className="text-blue-400">System</span>
            </span>
            <span className="text-[10px] sm:text-xs font-bold text-amber-400 uppercase tracking-widest block pt-1">
              Centres of Excellence
            </span>
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-white tracking-tight font-display">
          {isLogin ? "Sign in to your account" : "Create your school account"}
        </h2>
        <p className="mt-2 text-center text-sm text-slate-400">
          {isLogin ? "Or " : "Already have an account? "}
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setError("");
              setSuccess("");
            }}
            className="font-semibold text-blue-400 hover:text-blue-300 transition-colors focus:outline-none"
          >
            {isLogin ? "register a new profile" : "sign in here"}
          </button>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4 sm:px-0">
        <div className="glass-card py-8 px-4 sm:px-10 sm:rounded-3xl border border-white/10">
          {error && (
            <div className="mb-5 bg-red-500/10 border-l-4 border-red-500 p-4 rounded-r-xl flex items-start gap-3 border border-white/5">
              <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div className="text-sm text-red-200 font-medium">{error}</div>
            </div>
          )}

          {success && (
            <div className="mb-5 bg-emerald-500/10 border-l-4 border-emerald-500 p-4 rounded-r-xl flex items-start gap-3 border border-white/5">
              <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-sm text-emerald-200 font-medium">{success}</div>
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            {!isLogin && (
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. David Tennant"
                  className="appearance-none block w-full px-4 py-2.5 glass-input rounded-xl text-sm transition-all shadow-inner"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Email address</label>
              <div className="relative rounded-xl shadow-inner">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@school.com"
                  className="appearance-none block w-full pl-10 pr-4 py-2.5 glass-input rounded-xl text-sm transition-all"
                />
              </div>
            </div>

            {!isLogin && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="block w-full pl-3 pr-10 py-2.5 glass-select rounded-xl text-sm transition-all shadow-inner"
                  >
                    <option value={UserRole.STUDENT}>Student</option>
                    <option value={UserRole.TEACHER}>Teacher</option>
                    <option value={UserRole.ADMIN}>Admin</option>
                  </select>
                </div>

                {role === UserRole.STUDENT && (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Class</label>
                    <select
                      value={classId}
                      onChange={(e) => setClassId(e.target.value)}
                      className="block w-full pl-3 pr-10 py-2.5 glass-select rounded-xl text-sm transition-all shadow-inner"
                    >
                      <option value="class-1">Grade 10-A</option>
                      <option value="class-2">Grade 11-B</option>
                      <option value="class-3">Grade 12-C</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Password</label>
              <div className="relative rounded-xl shadow-inner">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Key className="h-4 w-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="appearance-none block w-full pl-10 pr-4 py-2.5 glass-input rounded-xl text-sm transition-all"
                />
              </div>
            </div>

            {isLogin && (
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center">
                  <input
                    id="remember-me"
                    type="checkbox"
                    defaultChecked
                    className="h-4 w-4 text-blue-500 focus:ring-blue-400/50 bg-slate-900 border-white/10 rounded-lg"
                  />
                  <label htmlFor="remember-me" className="ml-2 block text-sm text-slate-300">
                    Remember me
                  </label>
                </div>
                <div className="text-sm">
                  <button
                    type="button"
                    onClick={() => alert("Please register a new user profile if you forgot your credentials.")}
                    className="font-semibold text-blue-400 hover:text-blue-300 transition-colors bg-transparent border-none p-0 cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2.5 px-4 rounded-xl shadow-lg shadow-blue-600/20 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed border border-blue-400/20 cursor-pointer"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Processing...
                  </span>
                ) : isLogin ? (
                  <span className="flex items-center gap-2"><LogIn className="w-4 h-4" /> Sign In</span>
                ) : (
                  <span className="flex items-center gap-2"><UserPlus className="w-4 h-4" /> Create Account</span>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
