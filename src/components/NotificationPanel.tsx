import React from "react";
import { Notification } from "../types";
import { api } from "../api";
import { Bell, BookOpen, Award, Megaphone, AlertCircle, Check } from "lucide-react";

interface NotificationPanelProps {
  notifications: Notification[];
  userId: string;
  onRefresh: () => void;
}

export default function NotificationPanel({ notifications, userId, onRefresh }: NotificationPanelProps) {
  const handleMarkRead = async (id: string) => {
    try {
      await api.markNotificationRead(id);
      onRefresh();
    } catch (e) {
      console.error(e);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead(userId);
      onRefresh();
    } catch (e) {
      console.error(e);
    }
  };

  const getIcon = (type: Notification["type"]) => {
    switch (type) {
      case "assignment":
        return <BookOpen className="w-4 h-4 text-blue-400" />;
      case "grade":
        return <Award className="w-4 h-4 text-emerald-400" />;
      case "announcement":
        return <Megaphone className="w-4 h-4 text-amber-400" />;
      case "reminder":
        return <AlertCircle className="w-4 h-4 text-rose-400" />;
      default:
        return <Bell className="w-4 h-4 text-slate-300" />;
    }
  };

  const getBg = (type: Notification["type"]) => {
    switch (type) {
      case "assignment":
        return "bg-blue-500/10 border-blue-500/20";
      case "grade":
        return "bg-emerald-500/10 border-emerald-500/20";
      case "announcement":
        return "bg-amber-500/10 border-amber-500/20";
      case "reminder":
        return "bg-rose-500/10 border-rose-500/20";
      default:
        return "bg-white/5 border-white/10";
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="w-80 glass-card rounded-2xl shadow-xl border border-white/10 overflow-hidden text-slate-100 font-sans">
      <div className="p-4 bg-white/5 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-slate-300" />
          <span className="font-semibold text-white text-sm">Notifications</span>
          {unreadCount > 0 && (
            <span className="bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-md shadow-blue-500/20">
              {unreadCount} new
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="text-xs font-semibold text-blue-400 hover:text-blue-300 hover:underline transition-all cursor-pointer"
          >
            Mark all read
          </button>
        )}
      </div>

      <div className="max-h-96 overflow-y-auto divide-y divide-white/5">
        {notifications.length === 0 ? (
          <div className="p-6 text-center text-slate-400 text-xs font-medium">
            No notifications yet
          </div>
        ) : (
          notifications.map((notification) => (
            <div
              key={notification.id}
              className={`p-3.5 transition-colors flex gap-3 relative border-l-2 ${
                notification.read ? "border-l-transparent" : "border-l-blue-500 bg-blue-500/10"
              }`}
            >
              <div className={`p-2 rounded-xl border h-9 w-9 flex items-center justify-center shrink-0 ${getBg(notification.type)}`}>
                {getIcon(notification.type)}
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-xs font-semibold text-white ${notification.read ? "opacity-75" : ""}`}>
                  {notification.title}
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-2 leading-relaxed">
                  {notification.message}
                </p>
                <span className="text-[10px] text-slate-400 block mt-1">
                  {new Date(notification.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              {!notification.read && (
                <button
                  onClick={() => handleMarkRead(notification.id)}
                  title="Mark as read"
                  className="h-5 w-5 rounded-full hover:bg-white/10 text-slate-400 hover:text-blue-400 flex items-center justify-center shrink-0 self-center cursor-pointer transition-colors"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
