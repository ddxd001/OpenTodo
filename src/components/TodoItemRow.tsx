import { useState, useEffect, useRef, forwardRef } from "react";
import type { TodoItem, Priority, Subtask, RepeatType } from "../types/todo";
import { getNextOccurrence } from "../utils/date";

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: "low", label: "低" },
  { value: "medium", label: "中" },
  { value: "high", label: "高" },
];

const REPEAT_OPTIONS: { value: RepeatType | ""; label: string }[] = [
  { value: "", label: "不重复" },
  { value: "daily", label: "每日" },
  { value: "weekly", label: "每周" },
  { value: "monthly", label: "每月" },
];

function formatDueDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  d.setHours(0, 0, 0, 0);
  if (d.getTime() === today.getTime()) return "今天";
  if (d.getTime() === tomorrow.getTime()) return "明天";
  return d.toLocaleDateString("zh-CN", { month: "short", day: "numeric" });
}

function priorityLabel(p: Priority): string {
  const map: Record<Priority, string> = { low: "低", medium: "中", high: "高" };
  return map[p];
}

interface Props {
  item: TodoItem;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, patch: Partial<TodoItem>) => void;
  selected?: boolean;
  onSelect?: () => void;
}

function toggleSubtask(subtasks: Subtask[], id: string): Subtask[] {
  return subtasks.map((s) =>
    s.id === id ? { ...s, completed: !s.completed } : s
  );
}

export const TodoItemRow = forwardRef<HTMLLIElement, Props>(function TodoItemRow(
  { item, onToggle, onDelete, onUpdate, selected, onSelect },
  ref
) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(item.title);
  const [description, setDescription] = useState(item.description ?? "");
  const [priority, setPriority] = useState<Priority>(item.priority);
  const [dueDate, setDueDate] = useState(item.dueDate?.slice(0, 10) ?? "");
  const [repeat, setRepeat] = useState<RepeatType | "">(item.repeat ?? "");
  const [tags, setTags] = useState<string[]>(item.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [subtasks, setSubtasks] = useState<Subtask[]>(item.subtasks ?? []);
  const [subtaskInput, setSubtaskInput] = useState("");
  const [subtasksExpanded, setSubtasksExpanded] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing && inputRef.current) inputRef.current.focus();
  }, [editing]);

  useEffect(() => {
    setSubtasks(item.subtasks ?? []);
  }, [item.subtasks]);

  const handleSave = () => {
    const t = title.trim();
    if (!t) return;
    onUpdate(item.id, {
      title: t,
      description: description.trim() || undefined,
      priority,
      dueDate: dueDate ? new Date(dueDate + "T23:59:59").toISOString() : undefined,
      repeat: repeat || undefined,
      tags: tags.length ? tags : undefined,
      subtasks,
    });
    setEditing(false);
  };

  const handleAddTag = () => {
    const t = tagInput.trim();
    if (!t || tags.includes(t)) return;
    const next = [...tags, t];
    setTags(next);
    setTagInput("");
    onUpdate(item.id, { tags: next });
  };

  const handleRemoveTag = (tag: string) => {
    const next = tags.filter((x) => x !== tag);
    setTags(next);
    onUpdate(item.id, { tags: next });
  };

  const handleToggleSubtask = (subtaskId: string) => {
    const next = toggleSubtask(item.subtasks ?? [], subtaskId);
    onUpdate(item.id, { subtasks: next });
  };

  const handleAddSubtask = () => {
    const t = subtaskInput.trim();
    if (!t) return;
    const next = [...subtasks, { id: generateId(), title: t, completed: false }];
    setSubtasks(next);
    setSubtaskInput("");
    onUpdate(item.id, { subtasks: next });
  };

  const handleRemoveSubtask = (subtaskId: string) => {
    const next = subtasks.filter((s) => s.id !== subtaskId);
    setSubtasks(next);
    onUpdate(item.id, { subtasks: next });
  };

  const handleCancel = () => {
    setTitle(item.title);
    setDescription(item.description ?? "");
    setPriority(item.priority);
    setDueDate(item.dueDate?.slice(0, 10) ?? "");
    setRepeat(item.repeat ?? "");
    setTags(item.tags ?? []);
    setSubtasks(item.subtasks ?? []);
    setEditing(false);
  };

  if (editing) {
    return (
      <li ref={ref} className="todo-item todo-item-editing">
        <span className="todo-item-checkbox-placeholder" aria-hidden />
        <div className="todo-item-edit">
          <input
            ref={inputRef}
            className="todo-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="任务标题"
            onKeyDown={(e) => e.key === "Enter" && handleSave()}
          />
          <input
            className="todo-input todo-input-sm"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="备注（可选）"
            onKeyDown={(e) => e.key === "Enter" && handleSave()}
          />
          <div className="todo-item-edit-row">
            <div className="field-group">
              <span className="field-label">优先级</span>
              <select
                className="todo-select"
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
              <label className="field-label" htmlFor={`edit-due-${item.id}`}>
                截止日期
              </label>
              <div className="date-field" data-has-value={!!dueDate}>
                <input
                  id={`edit-due-${item.id}`}
                  type="date"
                  className="todo-input todo-input-date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  aria-describedby={`edit-due-hint-${item.id}`}
                />
                {!dueDate && <span className="date-placeholder">添加截止日期</span>}
              </div>
              <span id={`edit-due-hint-${item.id}`} className="field-hint">
                用于「今日」视图与排序
              </span>
            </div>
            <div className="field-group">
              <span className="field-label">重复</span>
              <select
                className="todo-select"
                value={repeat}
                onChange={(e) => setRepeat((e.target.value || "") as RepeatType | "")}
                aria-label="重复"
              >
                {REPEAT_OPTIONS.map((o) => (
                  <option key={o.value || "none"} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="todo-item-tags-edit">
            <span className="field-label">标签</span>
            <div className="tag-chips">
              {tags.map((tag) => (
                <span key={tag} className="tag-chip">
                  {tag}
                  <button
                    type="button"
                    className="tag-chip-remove"
                    onClick={() => handleRemoveTag(tag)}
                    aria-label={`移除标签 ${tag}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="tag-add">
              <input
                className="todo-input todo-input-sm"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="添加标签…"
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddTag())}
              />
              <button type="button" className="btn btn-sm btn-primary" onClick={handleAddTag}>
                添加
              </button>
            </div>
          </div>
          <div className="todo-item-subtasks-edit">
            <span className="field-label">子任务</span>
            <ul className="subtask-list">
              {subtasks.map((s) => (
                <li key={s.id} className="subtask-item subtask-item-edit">
                  <input
                    type="checkbox"
                    className="todo-checkbox"
                    checked={s.completed}
                    onChange={() => {
                      const next = toggleSubtask(subtasks, s.id);
                      setSubtasks(next);
                      onUpdate(item.id, { subtasks: next });
                    }}
                    aria-label={s.title}
                  />
                  <span className={`subtask-title ${s.completed ? "completed" : ""}`}>
                    {s.title}
                  </span>
                  <button
                    type="button"
                    className="btn-icon btn-icon-danger"
                    onClick={() => handleRemoveSubtask(s.id)}
                    aria-label="删除子任务"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
            <div className="subtask-add">
              <input
                className="todo-input todo-input-sm"
                value={subtaskInput}
                onChange={(e) => setSubtaskInput(e.target.value)}
                placeholder="添加子任务…"
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddSubtask())}
              />
              <button type="button" className="btn btn-sm btn-primary" onClick={handleAddSubtask}>
                添加
              </button>
            </div>
          </div>
          <div className="todo-item-edit-actions">
            <button type="button" className="btn btn-ghost" onClick={handleCancel}>
              取消
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              保存
            </button>
          </div>
        </div>
      </li>
    );
  }

  const subtaskList = item.subtasks ?? [];
  const subtaskDone = subtaskList.filter((s) => s.completed).length;

  return (
    <li
      ref={ref}
      className={`todo-item ${item.completed ? "completed" : ""} ${selected ? "selected" : ""}`}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest(".todo-item-actions")) onSelect?.();
      }}
    >
      <input
        type="checkbox"
        className="todo-checkbox"
        checked={item.completed}
        onChange={() => onToggle(item.id)}
        aria-label={`标记「${item.title}」为${item.completed ? "未完成" : "已完成"}`}
      />
      <div
        className="todo-item-body"
        onClick={() => !item.completed && setEditing(true)}
        role={item.completed ? undefined : "button"}
        tabIndex={item.completed ? undefined : 0}
        onKeyDown={(e) => !item.completed && (e.key === "Enter" || e.key === " ") && setEditing(true)}
      >
        <p className="todo-item-title">{item.title}</p>
        {item.description && (
          <p className="todo-item-description">{item.description}</p>
        )}
        <div className="todo-item-meta">
          <span className={`priority-badge priority-${item.priority}`}>
            {priorityLabel(item.priority)}
          </span>
          {item.dueDate && (
            <span className="todo-item-due">
              截止：{formatDueDate(item.dueDate)}
            </span>
          )}
          {item.repeat && item.dueDate && (
            <span className="todo-item-repeat">
              {item.repeat === "daily" ? "每日" : item.repeat === "weekly" ? "每周" : "每月"} · 下次：
              {formatDueDate(getNextOccurrence(item.dueDate, item.repeat))}
            </span>
          )}
        </div>
        {item.tags && item.tags.length > 0 && (
          <div className="todo-item-tags">
            {item.tags.map((tag) => (
              <span key={tag} className="tag-chip tag-chip-view">
                {tag}
              </span>
            ))}
          </div>
        )}
        {subtaskList.length > 0 && (
          <div
            className="todo-item-subtasks"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="subtask-toggle"
              onClick={(e) => {
                e.stopPropagation();
                setSubtasksExpanded((prev) => !prev);
              }}
              aria-expanded={subtasksExpanded}
            >
              {subtasksExpanded ? "▼" : "▶"} 子任务 {subtaskDone}/{subtaskList.length}
            </button>
            {subtasksExpanded && (
              <ul className="subtask-list">
                {subtaskList.map((s) => (
                  <li key={s.id} className="subtask-item">
                    <input
                      type="checkbox"
                      className="todo-checkbox"
                      checked={s.completed}
                      onChange={() => handleToggleSubtask(s.id)}
                      aria-label={s.title}
                    />
                    <span className={`subtask-title ${s.completed ? "completed" : ""}`}>
                      {s.title}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      <div className="todo-item-actions">
        {!item.completed && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setEditing(true)}
            aria-label="编辑"
          >
            编辑
          </button>
        )}
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => onDelete(item.id)}
          aria-label={`删除「${item.title}」`}
        >
          删除
        </button>
      </div>
    </li>
  );
});
