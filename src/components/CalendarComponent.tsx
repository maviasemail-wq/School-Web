import React, { useState } from "react";
import { Assignment } from "../types";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";

interface CalendarComponentProps {
  assignments: Assignment[];
}

export default function CalendarComponent({ assignments }: CalendarComponentProps) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  // Days in month calculation
  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const prevTotalDays = new Date(year, month, 0).getDate();

  const days: Array<{ date: Date; currentMonth: boolean; key: string }> = [];

  // Add previous month filler days
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, prevTotalDays - i);
    days.push({ date: d, currentMonth: false, key: `prev-${d.getTime()}` });
  }

  // Add current month days
  for (let i = 1; i <= totalDays; i++) {
    const d = new Date(year, month, i);
    days.push({ date: d, currentMonth: true, key: `curr-${d.getTime()}` });
  }

  // Add next month filler days
  const remainingCells = 42 - days.length;
  for (let i = 1; i <= remainingCells; i++) {
    const d = new Date(year, month + 1, i);
    days.push({ date: d, currentMonth: false, key: `next-${d.getTime()}` });
  }

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const getAssignmentsForDate = (date: Date) => {
    return assignments.filter(assign => {
      const dueDate = new Date(assign.dueDate);
      return (
        dueDate.getDate() === date.getDate() &&
        dueDate.getMonth() === date.getMonth() &&
        dueDate.getFullYear() === date.getFullYear()
      );
    });
  };

  return (
    <div className="glass-card rounded-2xl p-6 text-slate-100 border border-white/10 shadow-xl overflow-hidden font-sans">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight font-display">Academic Calendar</h3>
            <p className="text-xs text-slate-400 font-medium">Homework deadlines and assignment timelines</p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-white/5 p-1.5 rounded-xl border border-white/5">
          <button
            onClick={handlePrevMonth}
            className="p-1.5 hover:bg-white/10 rounded-lg text-slate-300 hover:text-blue-400 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-slate-200 px-3 min-w-32 text-center">
            {monthNames[month]} {year}
          </span>
          <button
            onClick={handleNextMonth}
            className="p-1.5 hover:bg-white/10 rounded-lg text-slate-300 hover:text-blue-400 transition-all cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center mb-2">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
          <div key={day} className="text-xs font-bold text-slate-400 py-2 uppercase tracking-wider">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2">
        {days.map(({ date, currentMonth, key }) => {
          const dayAssignments = getAssignmentsForDate(date);
          const isToday = new Date().toDateString() === date.toDateString();

          return (
            <div
              key={key}
              className={`min-h-24 p-2 rounded-xl border flex flex-col justify-between transition-all ${
                currentMonth 
                  ? isToday 
                    ? "bg-blue-500/10 border-blue-500/30 ring-1 ring-blue-500/25 shadow-sm" 
                    : "bg-white/5 border-white/5"
                  : "bg-white/2 border-white/5 text-slate-500"
              }`}
            >
              <div className="flex justify-between items-center mb-1">
                <span className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full ${
                  isToday 
                    ? "bg-blue-600 text-white font-extrabold" 
                    : currentMonth ? "text-slate-200" : "text-slate-500"
                }`}>
                  {date.getDate()}
                </span>
                {dayAssignments.length > 0 && (
                  <span className="h-2 w-2 rounded-full bg-blue-400 animate-pulse" />
                )}
              </div>

              <div className="flex-1 overflow-y-auto space-y-1">
                {dayAssignments.map(assign => (
                  <div
                    key={assign.id}
                    className="p-1 bg-gradient-to-r from-blue-500/10 to-indigo-500/10 hover:from-blue-500/20 hover:to-indigo-500/20 border border-blue-500/25 rounded text-[9px] font-semibold text-blue-300 truncate cursor-pointer transition-colors"
                    title={`${assign.title} (${assign.subjectName})`}
                  >
                    {assign.title}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 border-t border-white/5 pt-4 flex gap-4 text-xs font-medium text-slate-400">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-blue-600" />
          <span>Today</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-blue-500/20 border border-blue-500/35" />
          <span>Assignment Due Date</span>
        </div>
      </div>
    </div>
  );
}
