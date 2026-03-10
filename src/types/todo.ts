export type Priority = "low" | "medium" | "high";

/** 重复规则：每日 / 每周 / 每月 */
export type RepeatType = "daily" | "weekly" | "monthly";

export interface TodoList {
  id: string;
  name: string;
  /** 是否已归档，归档列表可折叠显示 */
  archived?: boolean;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TodoItem {
  id: string;
  listId: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: Priority;
  dueDate?: string;
  repeat?: RepeatType;
  tags?: string[];
  subtasks?: Subtask[];
  createdAt: string;
  updatedAt: string;
}

export interface AppState {
  lists: TodoList[];
  items: TodoItem[];
}
