"use client";

import { useState } from "react";

type Status = "TODO" | "IN_PROGRESS" | "DONE";
type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

type Task = {
  id: string;
  title: string;
  description: string | null;
  status: Status;
  priority: Priority;
  position: number;
  assigneeId: string | null;
  assignee: { id: string; name: string } | null;
};

const COLUMNS: { status: Status; label: string }[] = [
  { status: "TODO", label: "To do" },
  { status: "IN_PROGRESS", label: "In progress" },
  { status: "DONE", label: "Done" },
];

const PRIORITY_STYLES: Record<Priority, string> = {
  LOW: "bg-slate-100 text-slate-600",
  MEDIUM: "bg-blue-100 text-blue-700",
  HIGH: "bg-amber-100 text-amber-700",
  URGENT: "bg-red-100 text-red-700",
};

export function Board({
  projectId,
  initialTasks,
}: {
  projectId: string;
  initialTasks: Task[];
}) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [error, setError] = useState<string | null>(null);

  async function createTask(title: string) {
    const res = await fetch(`/api/projects/${projectId}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    const json = await res.json();
    if (!res.ok) return setError(json.error?.message ?? "Failed to add task");
    setTasks((t) => [...t, json.data]);
  }

  // Optimistic move: update UI immediately, reconcile/rollback on the response.
  async function moveTask(id: string, status: Status) {
    const prev = tasks;
    setTasks((t) => t.map((x) => (x.id === id ? { ...x, status } : x)));
    const res = await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      setTasks(prev); // rollback
      const json = await res.json();
      setError(json.error?.message ?? "Failed to move task");
    }
  }

  async function deleteTask(id: string) {
    const prev = tasks;
    setTasks((t) => t.filter((x) => x.id !== id));
    const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setTasks(prev);
      const json = await res.json();
      setError(json.error?.message ?? "Failed to delete task");
    }
  }

  return (
    <div>
      {error && (
        <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const colTasks = tasks
            .filter((t) => t.status === col.status)
            .sort((a, b) => a.position - b.position);
          return (
            <section
              key={col.status}
              className="rounded-xl border border-slate-200 bg-slate-100/60 p-3"
            >
              <header className="mb-3 flex items-center justify-between px-1">
                <h2 className="text-sm font-semibold text-slate-700">{col.label}</h2>
                <span className="rounded-full bg-white px-2 text-xs text-slate-500">
                  {colTasks.length}
                </span>
              </header>

              <ul className="space-y-2">
                {colTasks.map((task) => (
                  <li
                    key={task.id}
                    className="group rounded-lg border border-slate-200 bg-white p-3 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium">{task.title}</p>
                      <button
                        onClick={() => deleteTask(task.id)}
                        className="text-slate-300 opacity-0 transition hover:text-red-500 group-hover:opacity-100"
                        aria-label="Delete task"
                      >
                        ×
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${PRIORITY_STYLES[task.priority]}`}
                      >
                        {task.priority}
                      </span>
                      <select
                        value={task.status}
                        onChange={(e) => moveTask(task.id, e.target.value as Status)}
                        className="rounded border border-slate-200 bg-white px-1 py-0.5 text-xs text-slate-600"
                      >
                        {COLUMNS.map((c) => (
                          <option key={c.status} value={c.status}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </li>
                ))}
              </ul>

              {col.status === "TODO" && <AddTask onAdd={createTask} />}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function AddTask({ onAdd }: { onAdd: (title: string) => void }) {
  const [title, setTitle] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        onAdd(title.trim());
        setTitle("");
      }}
      className="mt-2"
    >
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="+ Add a task"
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
      />
    </form>
  );
}
