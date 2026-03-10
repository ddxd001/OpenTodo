import { useEffect, useRef } from "react";
import type { TodoItem } from "./types/todo";
import { isToday, isOverdue } from "./utils/date";

const CHECK_INTERVAL_MS = 60_000; // 每分钟检查一次

function shouldNotify(item: TodoItem): boolean {
  if (item.completed || !item.dueDate) return false;
  const due = new Date(item.dueDate);
  const now = new Date();
  return isToday(item.dueDate) || isOverdue(item.dueDate);
}

export function useDueReminder(items: TodoItem[]) {
  const notifiedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;

    const requestPermission = () => {
      if (Notification.permission === "default") {
        Notification.requestPermission();
      }
    };

    const check = () => {
      if (Notification.permission !== "granted") return;

      const toNotify = items.filter(
        (item) => shouldNotify(item) && !notifiedRef.current.has(item.id)
      );

      for (const item of toNotify) {
        notifiedRef.current.add(item.id);
        try {
          new Notification("OpenTodo 截止提醒", {
            body: item.title,
            tag: item.id,
          });
        } catch {
          // 忽略通知失败
        }
      }
    };

    requestPermission();
    check();
    const id = setInterval(check, CHECK_INTERVAL_MS);
    return () => clearInterval(id);
  }, [items]);
}
