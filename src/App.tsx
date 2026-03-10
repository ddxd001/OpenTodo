import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { loadAppState, saveAppState } from "./storage";
import type { TodoItem, TodoList, Priority } from "./types/todo";
import { TodoItemRow } from "./components/TodoItemRow";
import { AddTodoForm } from "./components/AddTodoForm";
import { ListSwitcher } from "./components/ListSwitcher";
import { ShortcutHelp } from "./components/ShortcutHelp";
import { isToday, isOverdue, getNextOccurrence } from "./utils/date";
import { DEFAULT_LIST_ID } from "./constants";
import { useTray } from "./useTray";
import { useDueReminder } from "./useDueReminder";
import { useLang } from "./i18n";
import "./App.css";

type Filter = "all" | "active" | "completed" | "today";
type SortBy = "created" | "priority" | "due";

const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
const THEME_KEY = "opentodo_theme";

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [lists, setLists] = useState<TodoList[]>([]);
  const [items, setItems] = useState<TodoItem[]>([]);
  const [currentListId, setCurrentListId] = useState(DEFAULT_LIST_ID);
  const [filter, setFilter] = useState<Filter>("all");
  const [sortBy, setSortBy] = useState<SortBy>("created");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<Priority | "">("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      const t = localStorage.getItem(THEME_KEY);
      return t === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });
  const addInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const taskRowRefs = useRef<Record<string, HTMLLIElement | null>>({});
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showShortcutHelp, setShowShortcutHelp] = useState(false);
  const { t, lang, setLang } = useLang();

  useTray();
  useDueReminder(items);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {}
  }, [theme]);

  const load = useCallback(async () => {
    try {
      setError(null);
      const state = await loadAppState();
      setLists(state.lists);
      setItems(state.items);
      const active = state.lists.filter((l: TodoList) => !l.archived);
      const currentActive = active.some((l: TodoList) => l.id === currentListId);
      if (!currentActive && active.length > 0) {
        setCurrentListId(active[0].id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setLists([{ id: DEFAULT_LIST_ID, name: "默认" }]);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const save = useCallback(async (nextLists: TodoList[], nextItems: TodoItem[]) => {
    try {
      await saveAppState({ lists: nextLists, items: nextItems });
      setLists(nextLists);
      setItems(nextItems);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addTodo = async (opts: { title: string; priority: Priority; dueDate?: string }) => {
    const now = new Date().toISOString();
    const newItem: TodoItem = {
      id: generateId(),
      listId: currentListId,
      title: opts.title,
      completed: false,
      priority: opts.priority,
      dueDate: opts.dueDate,
      createdAt: now,
      updatedAt: now,
    };
    await save(lists, [newItem, ...items]);
  };

  const toggleTodo = async (id: string) => {
    const item = items.find((t) => t.id === id);
    const next = items.map((t) =>
      t.id === id ? { ...t, completed: !t.completed, updatedAt: new Date().toISOString() } : t
    );
    if (
      item &&
      item.repeat &&
      item.dueDate &&
      !item.completed
    ) {
      const nextDue = getNextOccurrence(item.dueDate, item.repeat);
      const nextItem: TodoItem = {
        ...item,
        id: generateId(),
        completed: false,
        dueDate: nextDue,
        subtasks: (item.subtasks ?? []).map((s) => ({ ...s, completed: false })),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      next.push(nextItem);
    }
    await save(lists, next);
  };

  const deleteTodo = async (id: string) => {
    await save(lists, items.filter((t) => t.id !== id));
  };

  const updateTodo = async (id: string, patch: Partial<TodoItem>) => {
    const next = items.map((t) =>
      t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t
    );
    await save(lists, next);
  };

  const addList = (name: string) => {
    const id = generateId();
    const newLists = [...lists, { id, name, archived: false }];
    setCurrentListId(id);
    save(newLists, items);
  };

  const renameList = (id: string, name: string) => {
    const newLists = lists.map((l) => (l.id === id ? { ...l, name } : l));
    save(newLists, items);
  };

  const deleteList = async (id: string) => {
    if (id === DEFAULT_LIST_ID) return;
    const newLists = lists.filter((l) => l.id !== id);
    const newItems = items.map((t) => (t.listId === id ? { ...t, listId: DEFAULT_LIST_ID } : t));
    if (currentListId === id) setCurrentListId(DEFAULT_LIST_ID);
    setLists(newLists);
    setItems(newItems);
    try {
      await saveAppState({ lists: newLists, items: newItems });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setLists(lists);
      setItems(items);
    }
  };

  const archiveList = (id: string) => {
    if (id === DEFAULT_LIST_ID) return;
    const newLists = lists.map((l) => (l.id === id ? { ...l, archived: true } : l));
    if (currentListId === id) setCurrentListId(DEFAULT_LIST_ID);
    save(newLists, items);
  };

  const unarchiveList = (id: string) => {
    const newLists = lists.map((l) => (l.id === id ? { ...l, archived: false } : l));
    save(newLists, items);
  };

  const handleExport = () => {
    const state = { lists, items };
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `opentodo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const text = reader.result as string;
        const state = JSON.parse(text) as { lists?: TodoList[]; items?: TodoItem[] };
        if (!state?.lists?.length || !Array.isArray(state?.items)) {
          alert("无效的备份文件格式");
          return;
        }
        if (!window.confirm("导入将覆盖当前所有列表和任务，是否继续？")) return;
        await save(state.lists, state.items);
        setLists(state.lists);
        setItems(state.items);
        setCurrentListId(state.lists[0]?.id ?? DEFAULT_LIST_ID);
        e.target.value = "";
      } catch {
        alert("解析文件失败");
      }
    };
    reader.readAsText(file);
  };

  const activeLists = useMemo(
    () => lists.filter((l) => !l.archived),
    [lists]
  );
  const archivedLists = useMemo(
    () => lists.filter((l) => l.archived),
    [lists]
  );
  const itemsInList = useMemo(
    () => items.filter((t) => t.listId === currentListId),
    [items, currentListId]
  );

  const filteredByView = useMemo(() => {
    switch (filter) {
      case "active":
        return itemsInList.filter((t) => !t.completed);
      case "completed":
        return itemsInList.filter((t) => t.completed);
      case "today":
        return itemsInList.filter(
          (t) =>
            !t.completed &&
            (!t.dueDate || isToday(t.dueDate) || isOverdue(t.dueDate))
        );
      default:
        return itemsInList;
    }
  }, [itemsInList, filter]);

  const filteredBySearch = useMemo(() => {
    let list = filteredByView;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.description ?? "").toLowerCase().includes(q) ||
          (t.tags ?? []).some((tag) => tag.toLowerCase().includes(q))
      );
    }
    if (selectedTags.length > 0) {
      list = list.filter((t) =>
        selectedTags.every((tag) => (t.tags ?? []).includes(tag))
      );
    }
    if (priorityFilter) {
      list = list.filter((t) => t.priority === priorityFilter);
    }
    return list;
  }, [filteredByView, searchQuery, selectedTags, priorityFilter]);

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    itemsInList.forEach((t) => (t.tags ?? []).forEach((tag) => set.add(tag)));
    return Array.from(set).sort();
  }, [itemsInList]);

  const {
    totalInList,
    completedInList,
    remainingInList,
    todayTotal,
    todayCompleted,
  } = useMemo(() => {
    const total = itemsInList.length;
    const completed = itemsInList.filter((t) => t.completed).length;
    const remaining = total - completed;

    const todayItems = items.filter(
      (t) => t.dueDate && (isToday(t.dueDate) || isOverdue(t.dueDate))
    );
    const todayDone = todayItems.filter((t) => t.completed).length;

    return {
      totalInList: total,
      completedInList: completed,
      remainingInList: remaining,
      todayTotal: todayItems.length,
      todayCompleted: todayDone,
    };
  }, [itemsInList, items]);

  const toggleTagFilter = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const sorted = useMemo(() => {
    const list = [...filteredBySearch];
    switch (sortBy) {
      case "priority":
        list.sort(
          (a, b) =>
            PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        break;
      case "due":
        list.sort((a, b) => {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        });
        break;
      default:
        list.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    }
    return list;
  }, [filteredBySearch, sortBy]);

  const isEditing = useCallback(() => {
    const el = document.activeElement;
    if (!el || !(el instanceof HTMLElement)) return false;
    const tag = el.tagName.toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return true;
    if (el.isContentEditable) return true;
    return false;
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key === "/") {
        e.preventDefault();
        setShowShortcutHelp((v) => !v);
        return;
      }
      if (showShortcutHelp) {
        if (e.key === "Escape") setShowShortcutHelp(false);
        return;
      }
      if (mod) {
        if (e.key === "n") {
          e.preventDefault();
          addInputRef.current?.focus();
          setSelectedTaskId(null);
          return;
        }
        if (e.key === "f") {
          e.preventDefault();
          searchInputRef.current?.focus();
          setSelectedTaskId(null);
          return;
        }
        return;
      }
      if (e.key === "Escape") {
        const el = document.activeElement as HTMLElement | null;
        if (el?.blur) el.blur();
        setShowShortcutHelp(false);
        setSelectedTaskId(null);
        return;
      }
      if (isEditing()) return;

      if (["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        const filters: Filter[] = ["all", "active", "today", "completed"];
        const idx = Number(e.key) - 1;
        setFilter(filters[idx]);
        return;
      }

      const sortedIds = sorted.map((i) => i.id);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (sortedIds.length === 0) return;
        if (!selectedTaskId) {
          setSelectedTaskId(sortedIds[0]);
          return;
        }
        const i = sortedIds.indexOf(selectedTaskId);
        if (i < sortedIds.length - 1) setSelectedTaskId(sortedIds[i + 1]);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (sortedIds.length === 0) return;
        if (!selectedTaskId) {
          setSelectedTaskId(sortedIds[sortedIds.length - 1]);
          return;
        }
        const i = sortedIds.indexOf(selectedTaskId);
        if (i > 0) setSelectedTaskId(sortedIds[i - 1]);
        return;
      }
      if (e.key === "Enter" && selectedTaskId) {
        e.preventDefault();
        toggleTodo(selectedTaskId);
        return;
      }
      if ((e.key === "Delete" || e.key === "Backspace") && selectedTaskId) {
        e.preventDefault();
        deleteTodo(selectedTaskId);
        const idx = sortedIds.indexOf(selectedTaskId);
        if (idx > 0) setSelectedTaskId(sortedIds[idx - 1]);
        else if (sortedIds.length > 1) setSelectedTaskId(sortedIds[1]);
        else setSelectedTaskId(null);
        return;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showShortcutHelp, sorted, selectedTaskId, toggleTodo, deleteTodo, isEditing]);

  useEffect(() => {
    if (!selectedTaskId || sorted.length === 0) return;
    const inList = sorted.some((i) => i.id === selectedTaskId);
    if (!inList) setSelectedTaskId(null);
  }, [selectedTaskId, sorted]);

  useEffect(() => {
    if (!selectedTaskId) return;
    const el = taskRowRefs.current[selectedTaskId];
    if (el) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedTaskId]);

  if (loading) {
    return (
      <div className="app">
        <div className="loading">加载中…</div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header-main">
          <h1 className="app-title">{t("appTitle")}</h1>
          <p className="app-subtitle">{t("appSubtitle")}</p>
        </div>
        <div className="app-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setLang(lang === "zh" ? "en" : "zh")}
            title={lang === "zh" ? "English" : "中文"}
            aria-label={lang === "zh" ? "Switch to English" : "切换到中文"}
          >
            {lang === "zh" ? "EN" : "中"}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
            title={theme === "dark" ? t("themeLight") : t("themeDark")}
            aria-label={theme === "dark" ? t("themeLight") : t("themeDark")}
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
          <label className="btn btn-ghost btn-sm">
            {t("import")}
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleImport}
              className="sr-only"
            />
          </label>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleExport}>
            {t("export")}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setShowShortcutHelp(true)}
            title={t("shortcutHelp")}
            aria-label={t("shortcutHelp")}
          >
            ?
          </button>
        </div>
      </header>

      <ListSwitcher
        lists={activeLists}
        archivedLists={archivedLists}
        currentId={currentListId}
        onSelect={setCurrentListId}
        onAddList={addList}
        onRenameList={renameList}
        onDeleteList={deleteList}
        onArchiveList={archiveList}
        onUnarchiveList={unarchiveList}
      />

      <AddTodoForm ref={addInputRef} onSubmit={addTodo} />

      <div className="stats-bar">
        <div className="stats-section">
          <div className="stats-title">{t("statsCurrentList")}</div>
          <div className="stats-line">
            {totalInList} {t("statsTotal")} · {completedInList} {t("statsCompleted")} ·{" "}
            {remainingInList} {t("statsRemaining")}
          </div>
          {totalInList > 0 && (
            <div className="stats-progress">
              <div
                className="stats-progress-inner"
                style={{ width: `${(completedInList / totalInList) * 100}%` }}
              />
            </div>
          )}
        </div>
        <div className="stats-section">
          <div className="stats-title">{t("statsToday")}</div>
          <div className="stats-line">
            {todayTotal === 0
              ? t("statsTodayEmpty")
              : `${todayCompleted}/${todayTotal} ${t("statsCompleted")}`}
          </div>
        </div>
      </div>

      <div className="toolbar">
        <div className="filter-bar">
          {(
            [
              ["all", t("filterAll")],
              ["active", t("filterActive")],
              ["today", t("filterToday")],
              ["completed", t("filterCompleted")],
            ] as const
          ).map(([f, label]) => (
            <button
              key={f}
              type="button"
              className={`btn btn-ghost ${filter === f ? "active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="sort-bar">
          <label className="sort-label" htmlFor="sort-select">
            {t("sortLabel")}
          </label>
          <select
            id="sort-select"
            className="todo-select todo-select-sm"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortBy)}
            aria-label={t("sortLabel")}
          >
            <option value="created">{t("sortCreated")}</option>
            <option value="priority">{t("sortPriority")}</option>
            <option value="due">{t("sortDue")}</option>
          </select>
          <select
            className="todo-select todo-select-sm"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter((e.target.value || "") as Priority | "")}
            aria-label={t("filterPriority")}
            title={t("filterPriority")}
          >
            <option value="">{t("filterPriorityAll")}</option>
            <option value="high">{t("priorityHigh")}</option>
            <option value="medium">{t("priorityMedium")}</option>
            <option value="low">{t("priorityLow")}</option>
          </select>
        </div>
      </div>

      <div className="search-bar">
        <input
          ref={searchInputRef}
          type="search"
          className="todo-input todo-input-search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label="搜索"
        />
      </div>
      {availableTags.length > 0 && (
        <div className="tag-filter-bar">
          <span className="tag-filter-label">{t("tagFilterLabel")}</span>
          {availableTags.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`btn btn-sm btn-ghost tag-filter-btn ${selectedTags.includes(tag) ? "active" : ""}`}
              onClick={() => toggleTagFilter(tag)}
            >
              {tag}
            </button>
          ))}
          {selectedTags.length > 0 && (
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => setSelectedTags([])}
            >
              {t("tagFilterClear")}
            </button>
          )}
        </div>
      )}

      {error && <div className="error">{error}</div>}

      <ul className="todo-list">
        {sorted.map((item) => (
          <TodoItemRow
            key={item.id}
            ref={(el) => {
              taskRowRefs.current[item.id] = el;
            }}
            item={item}
            onToggle={toggleTodo}
            onDelete={deleteTodo}
            onUpdate={updateTodo}
            selected={selectedTaskId === item.id}
            onSelect={() => setSelectedTaskId(item.id)}
          />
        ))}
      </ul>

      {showShortcutHelp && (
        <ShortcutHelp onClose={() => setShowShortcutHelp(false)} />
      )}

      {sorted.length === 0 && (
        <div className="empty-state">
          <p>
            {filter === "all" && !searchQuery.trim() && selectedTags.length === 0 && !priorityFilter
              ? t("emptyNoTasks")
              : searchQuery.trim() || selectedTags.length > 0 || priorityFilter
                ? t("emptyNoMatch")
                : t("emptyNoFilter")}
          </p>
        </div>
      )}
    </div>
  );
}
