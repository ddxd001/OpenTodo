import { useState } from "react";
import type { TodoList } from "../types/todo";
import { DEFAULT_LIST_ID } from "../constants";
import { useLang } from "../i18n";

interface Props {
  lists: TodoList[];
  archivedLists: TodoList[];
  currentId: string;
  onSelect: (id: string) => void;
  onAddList: (name: string) => void;
  onRenameList: (id: string, name: string) => void;
  onDeleteList: (id: string) => void;
  onArchiveList: (id: string) => void;
  onUnarchiveList: (id: string) => void;
}

export function ListSwitcher({
  lists,
  archivedLists,
  currentId,
  onSelect,
  onAddList,
  onRenameList,
  onDeleteList,
  onArchiveList,
  onUnarchiveList,
}: Props) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [archivedOpen, setArchivedOpen] = useState(false);
  const { t } = useLang();

  const currentList = lists.find((l) => l.id === currentId);
  const isDefault = currentId === DEFAULT_LIST_ID;

  const handleAdd = () => {
    const name = newName.trim();
    if (name) {
      onAddList(name);
      setNewName("");
      setAdding(false);
    }
  };

  const startEdit = (list: TodoList) => {
    setEditingId(list.id);
    setEditName(list.name);
  };

  const saveEdit = () => {
    if (editingId && editName.trim()) {
      onRenameList(editingId, editName.trim());
      setEditingId(null);
    }
  };

  const handleDeleteCurrent = () => {
    if (currentId === DEFAULT_LIST_ID) return;
    onDeleteList(currentId);
  };

  return (
    <div className="list-switcher">
      {/* 仅 Tab：点击名称切换列表，无内嵌按钮 */}
      <div className="list-switcher-tabs">
        {lists.map((list) => (
          <button
            key={list.id}
            type="button"
            className={`list-tab ${currentId === list.id ? "active" : ""}`}
            onClick={() => onSelect(list.id)}
            onDoubleClick={() => {
              if (list.id !== DEFAULT_LIST_ID) startEdit(list);
            }}
          >
            {list.id === DEFAULT_LIST_ID ? t("defaultList") : list.name}
          </button>
        ))}
        {adding ? (
          <div className="list-tab list-tab-add">
            <input
              className="list-tab-input"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="列表名称"
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAdd();
                if (e.key === "Escape") setAdding(false);
              }}
              autoFocus
            />
            <button type="button" className="btn btn-sm btn-primary" onClick={handleAdd}>
              添加
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setAdding(false)}>
              取消
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="list-tab list-tab-new"
            onClick={() => setAdding(true)}
          >
            + {t("newList")}
          </button>
        )}
      </div>

      {/* 当前列表操作栏：仅当选中非默认列表时显示，删除按钮独立于 Tab */}
      {!isDefault && currentList && (
        <div className="list-current-bar">
          {editingId === currentId ? (
            <>
              <input
                className="list-tab-input"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveEdit();
                  if (e.key === "Escape") setEditingId(null);
                }}
                autoFocus
              />
              <button type="button" className="btn btn-sm btn-primary" onClick={saveEdit}>
                保存
              </button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setEditingId(null)}>
                取消
              </button>
            </>
          ) : (
            <>
              <span className="list-current-name">{currentList.name}</span>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => startEdit(currentList)}>
                ✎ {t("listRename")}
              </button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => onArchiveList(currentId)}>
                📁 {t("listArchive")}
              </button>
              <button type="button" className="btn btn-sm btn-danger" onClick={handleDeleteCurrent}>
                × {t("listDelete")}
              </button>
            </>
          )}
        </div>
      )}

      {archivedLists.length > 0 && (
        <div className="list-archived">
          <button
            type="button"
            className="list-archived-toggle"
            onClick={() => setArchivedOpen((o) => !o)}
            aria-expanded={archivedOpen}
          >
            {archivedOpen ? "▼" : "▶"} {t("listArchived")} ({archivedLists.length})
          </button>
          {archivedOpen && (
            <div className="list-archived-tabs">
              {archivedLists.map((list) => (
                <div key={list.id} className="list-tab list-tab-archived">
                  <span className="list-tab-label">{list.name}</span>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => onUnarchiveList(list.id)}
                  >
                    ↩ {t("listUnarchive")}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => onDeleteList(list.id)}
                  >
                    × {t("listDelete")}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
