import React, { useState } from "react";
import { User } from "../types";
import { api } from "../api";
import { ShieldAlert, CheckCircle, User as UserIcon, Lock } from "lucide-react";

interface ProfileSettingsProps {
  user: User;
  onUpdateUser: (user: User) => void;
}

export default function ProfileSettings({ user, onUpdateUser }: ProfileSettingsProps) {
  // Profile settings state
  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(user.avatar || "");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passError, setPassError] = useState("");
  const [passSuccess, setPassSuccess] = useState("");
  const [passLoading, setPassLoading] = useState(false);

  // Avatar Options
  const avatars = [
    `https://api.dicebear.com/7.x/adventurer/svg?seed=Arthur`,
    `https://api.dicebear.com/7.x/adventurer/svg?seed=Jane`,
    `https://api.dicebear.com/7.x/adventurer/svg?seed=John`,
    `https://api.dicebear.com/7.x/adventurer/svg?seed=Alice`,
    `https://api.dicebear.com/7.x/adventurer/svg?seed=Bob`,
    `https://api.dicebear.com/7.x/adventurer/svg?seed=Charlie`,
    `https://api.dicebear.com/7.x/adventurer/svg?seed=David`,
    `https://api.dicebear.com/7.x/adventurer/svg?seed=Emma`
  ];

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const res = await api.updateProfile(user.id, { name, avatar });
      onUpdateUser(res.user);
      setSuccess("Profile updated successfully!");
    } catch (err: any) {
      setError(err.message || "Failed to update profile.");
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError("");
    setPassSuccess("");

    if (newPassword !== confirmPassword) {
      return setPassError("New passwords do not match!");
    }

    setPassLoading(true);
    try {
      await api.changePassword({ id: user.id, currentPassword, newPassword });
      setPassSuccess("Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setPassError(err.message || "Failed to change password. Make sure current password is correct.");
    } finally {
      setPassLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-slate-100 font-sans">
      {/* Profile details */}
      <div className="lg:col-span-2 glass-card rounded-2xl p-6 border border-white/10 shadow-xl overflow-hidden">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20">
            <UserIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight font-display">Personal Profile Settings</h3>
            <p className="text-xs text-slate-400 font-medium">Manage your public information and avatar</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 bg-red-500/10 border-l-4 border-red-500 p-4 rounded-r-xl flex items-start gap-3 border border-white/5">
            <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="text-sm text-red-200 font-medium">{error}</div>
          </div>
        )}

        {success && (
          <div className="mb-4 bg-emerald-500/10 border-l-4 border-emerald-500 p-4 rounded-r-xl flex items-start gap-3 border border-white/5">
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-sm text-emerald-200 font-medium">{success}</div>
          </div>
        )}

        <form onSubmit={handleUpdateProfile} className="space-y-6">
          <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-white/5">
            <img
              src={avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150"}
              alt={name}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-2xl border border-white/15 object-cover shadow-sm ring-4 ring-white/5"
            />
            
            <div className="flex-1 w-full text-center sm:text-left">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Select Your Avatar
              </span>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 mt-3">
                {avatars.map((avUrl, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setAvatar(avUrl)}
                    className={`p-1 bg-white/5 hover:bg-white/10 border rounded-lg transition-all cursor-pointer ${
                      avatar === avUrl 
                        ? "border-blue-500 ring-2 ring-blue-500/20" 
                        : "border-white/5"
                    }`}
                  >
                    <img src={avUrl} className="w-10 h-10 object-contain mx-auto" alt="Option" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full glass-input rounded-xl p-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Email Address (ReadOnly)
              </label>
              <input
                type="email"
                disabled
                value={user.email}
                className="block w-full px-4 py-2.5 bg-white/5 border border-white/5 rounded-xl text-slate-500 cursor-not-allowed text-sm font-medium"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 py-2.5 px-6 rounded-xl shadow-lg shadow-blue-500/10 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-all disabled:opacity-50 border border-blue-400/20 cursor-pointer"
            >
              {loading ? "Saving Changes..." : "Save Profile Details"}
            </button>
          </div>
        </form>
      </div>

      {/* Change Password settings */}
      <div className="glass-card rounded-2xl p-6 border border-white/10 shadow-xl overflow-hidden">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-rose-500/10 text-rose-400 rounded-xl border border-rose-500/20">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight font-display">Security Credentials</h3>
            <p className="text-xs text-slate-400 font-medium">Update account passwords and security</p>
          </div>
        </div>

        {passError && (
          <div className="mb-4 bg-red-500/10 border-l-4 border-red-500 p-4 rounded-r-xl flex items-start gap-3 border border-white/5">
            <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="text-sm text-red-200 font-medium">{passError}</div>
          </div>
        )}

        {passSuccess && (
          <div className="mb-4 bg-emerald-500/10 border-l-4 border-emerald-500 p-4 rounded-r-xl flex items-start gap-3 border border-white/5">
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-sm text-emerald-200 font-medium">{passSuccess}</div>
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full glass-input rounded-xl p-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              New Password
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full glass-input rounded-xl p-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full glass-input rounded-xl p-3 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={passLoading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl shadow-lg shadow-rose-500/10 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 transition-all disabled:opacity-50 mt-4 border border-rose-400/20 cursor-pointer"
          >
            {passLoading ? "Updating..." : "Update Security Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
