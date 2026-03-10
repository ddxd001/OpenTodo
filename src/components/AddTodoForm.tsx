import { forwardRef, useState } from "react";
import type { Priority } from "../types/todo";

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: "low", label: "低" },
  { value: "medium", label: "中" },
  { value: "high", label: "高" },
];

interface Props {
  onSubmit: (opts: { title: string; priority: Priority; dueDate?: string }) => void;
}

export const AddTodoForm = forwardRef<HTMLInputElement, Props>(function AddTodoForm(
  { onSubmit },
  ref
) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [dueDate, setDueDate] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    onSubmit({
      title: t,
      priority,
      dueDate: dueDate ? new Date(dueDate + "T23:59:59").toISOString() : undefined,
    });
    setTitle("");
    setDueDate("");
  };

  return (
    <form className="todo-form" onSubmit={handleSubmit}>
      <div className="todo-form-main">
        <input
          ref={ref}
          className="todo-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="添加新任务…"
          aria-label="新任务标题"
        />
        <button type="submit" className="btn btn-primary">
          添加
        </button>
      </div>
      <div className="todo-form-options">
        <div className="field-group">
          <span className="field-label">优先级</span>
          <select
            className="todo-select todo-select-sm"
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
            aria-label="优先级"
          >
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field-group field-group-date">
          <label className="field-label" htmlFor="add-due-date">
            截止日期
          </label>
          <div className="date-field" data-has-value={!!dueDate}>
            <input
              id="add-due-date"
              type="date"
              className="todo-input todo-input-date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              aria-describedby="add-due-date-hint"
            />
            {!dueDate && <span className="date-placeholder">添加截止日期</span>}
          </div>
          <span id="add-due-date-hint" className="field-hint">
            不选则不会出现在「今日」中
          </span>
        </div>
      </div>
    </form>
  );
});
