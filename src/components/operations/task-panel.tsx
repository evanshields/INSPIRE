"use client";

import { useState, useEffect, useCallback } from "react";
import type { PipelineDeal } from "@/app/(operations)/pipeline/page";
import { TASK_CATEGORY_LABELS } from "@/lib/constants";

interface TaskItem {
  id: string;
  dealId: string;
  title: string;
  description: string | null;
  category: string;
  priority: string;
  status: string;
  dueDate: string | null;
  assignedTo: string | null;
  assignedBy: string | null;
  completedAt: string | null;
  completedBy: string | null;
  createdAt: string;
}

interface TaskPanelProps {
  deal: PipelineDeal;
  onClose: () => void;
}

const PRIORITY_COLORS: Record<string, string> = {
  urgent: "bg-red-500",
  high: "bg-orange-500",
  medium: "bg-blue-500",
  low: "bg-gray-400",
};

function formatDate(d: string | null): string {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function isOverdue(dueDate: string | null, status: string): boolean {
  if (!dueDate || status === "complete" || status === "cancelled") return false;
  return new Date(dueDate) < new Date();
}

export function TaskPanel({ deal, onClose }: TaskPanelProps) {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("general");
  const [newPriority, setNewPriority] = useState("medium");
  const [newDueDate, setNewDueDate] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/tasks/${deal.id}`);
      if (res.ok) {
        const data = await res.json();
        setTasks(data.tasks);
      }
    } finally {
      setLoading(false);
    }
  }, [deal.id]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const addTask = async () => {
    if (!newTitle.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dealId: deal.id,
          title: newTitle.trim(),
          category: newCategory,
          priority: newPriority,
          dueDate: newDueDate || undefined,
        }),
      });
      if (res.ok) {
        setNewTitle("");
        setNewDueDate("");
        setShowAddForm(false);
        await fetchTasks();
      }
    } finally {
      setSaving(false);
    }
  };

  const updateTask = async (taskId: string, updates: Record<string, unknown>) => {
    await fetch("/api/admin/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: taskId, ...updates }),
    });
    await fetchTasks();
  };

  const activeTasks = tasks.filter((t) => t.status !== "complete" && t.status !== "cancelled");
  const completedTasks = tasks.filter((t) => t.status === "complete");

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />

      {/* Panel */}
      <div className="relative w-full max-w-md bg-background border-l shadow-xl flex flex-col animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h3 className="font-semibold text-sm">Tasks</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {deal.borrowerName} — {deal.id}
            </p>
          </div>
          <button
            onClick={onClose}
            className="size-8 flex items-center justify-center rounded-md hover:bg-muted"
          >
            <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading ? (
            <div className="flex justify-center py-8">
              <svg className="size-6 animate-spin text-muted-foreground" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          ) : (
            <>
              {/* Active Tasks */}
              {activeTasks.length === 0 && !showAddForm && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No open tasks for this deal.
                </p>
              )}

              {activeTasks.map((task) => (
                <div
                  key={task.id}
                  className={`flex items-start gap-3 p-3 rounded-md border ${
                    isOverdue(task.dueDate, task.status)
                      ? "border-red-200 bg-red-50 dark:border-red-900/30 dark:bg-red-950/20"
                      : "border-border"
                  }`}
                >
                  {/* Checkbox */}
                  <button
                    onClick={() => updateTask(task.id, { status: "complete" })}
                    className="mt-0.5 size-4 rounded border border-input flex-shrink-0 flex items-center justify-center hover:bg-primary hover:border-primary hover:text-primary-foreground transition-colors"
                    title="Complete task"
                  >
                    <span className="sr-only">Complete</span>
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium leading-tight">{task.title}</p>
                      <span
                        className={`flex-shrink-0 size-2 rounded-full ${
                          PRIORITY_COLORS[task.priority] || "bg-gray-400"
                        }`}
                        title={task.priority}
                      />
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                      <span>{TASK_CATEGORY_LABELS[task.category] || task.category}</span>
                      {task.dueDate && (
                        <span
                          className={
                            isOverdue(task.dueDate, task.status)
                              ? "text-red-500 font-medium"
                              : ""
                          }
                        >
                          Due {formatDate(task.dueDate)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {/* Add Task Form */}
              {showAddForm ? (
                <div className="p-3 rounded-md border border-primary/30 bg-primary/5 space-y-3">
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Task title..."
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && newTitle.trim()) addTask();
                      if (e.key === "Escape") setShowAddForm(false);
                    }}
                  />
                  <div className="flex gap-2">
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="flex-1 rounded-md border border-input bg-background px-2 py-1.5 text-xs"
                    >
                      {Object.entries(TASK_CATEGORY_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                    <select
                      value={newPriority}
                      onChange={(e) => setNewPriority(e.target.value)}
                      className="rounded-md border border-input bg-background px-2 py-1.5 text-xs"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setShowAddForm(false)}
                      className="rounded-md px-3 py-1.5 text-xs border border-input hover:bg-muted"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={addTask}
                      disabled={!newTitle.trim() || saving}
                      className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                    >
                      {saving ? "Adding..." : "Add Task"}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowAddForm(true)}
                  className="w-full rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors flex items-center justify-center gap-1"
                >
                  <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  Add Task
                </button>
              )}

              {/* Completed Tasks */}
              {completedTasks.length > 0 && (
                <div className="pt-2 border-t border-border">
                  <p className="text-xs font-medium text-muted-foreground mb-2">
                    Completed ({completedTasks.length})
                  </p>
                  {completedTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center gap-3 p-2 text-muted-foreground"
                    >
                      <button
                        onClick={() => updateTask(task.id, { status: "open" })}
                        className="size-4 rounded border border-primary bg-primary flex-shrink-0 flex items-center justify-center text-primary-foreground"
                        title="Reopen task"
                      >
                        <svg className="size-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </button>
                      <span className="text-sm line-through">{task.title}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
