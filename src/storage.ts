import type { AppState, TodoItem } from "./types/todo";
import { DEFAULT_LIST_ID } from "./constants";

const STORAGE_KEY = "opentodo_data";

async function isTauri(): Promise<boolean> {
  return typeof window !== "undefined" && "__TAURI__" in window;
}

function migrateLegacy(data: unknown): AppState {
  if (Array.isArray(data)) {
    const items = data as (TodoItem & { listId?: string })[];
    return {
      lists: [{ id: DEFAULT_LIST_ID, name: "默认", archived: false }],
      items: items.map((i) => ({
        ...i,
        listId: i.listId ?? DEFAULT_LIST_ID,
        subtasks: (i as TodoItem).subtasks ?? [],
        tags: (i as TodoItem).tags ?? [],
      })),
    };
  }
  const state = data as AppState;
  if (!state?.lists?.length || !Array.isArray(state.items)) {
    return {
      lists: [{ id: DEFAULT_LIST_ID, name: "默认", archived: false }],
      items: [],
    };
  }
  return {
    lists: state.lists.map((l) => ({ ...l, archived: l.archived ?? false })),
    items: state.items.map((i) => ({
      ...i,
      listId: i.listId ?? DEFAULT_LIST_ID,
      subtasks: i.subtasks ?? [],
      tags: i.tags ?? [],
    })),
  };
}

export async function loadAppState(): Promise<AppState> {
  let raw: string;
  if (await isTauri()) {
    const { invoke } = await import("@tauri-apps/api/core");
    raw = await invoke<string>("load_todos");
  } else {
    raw = localStorage.getItem(STORAGE_KEY) ?? "[]";
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    return migrateLegacy(parsed);
  } catch {
    return {
      lists: [{ id: DEFAULT_LIST_ID, name: "默认" }],
      items: [],
    };
  }
}

export async function saveAppState(state: AppState): Promise<void> {
  const json = JSON.stringify(state);
  if (await isTauri()) {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("save_todos", { todos: json });
  } else {
    localStorage.setItem(STORAGE_KEY, json);
  }
}
