import { useLang } from "../i18n";

interface Props {
  onClose: () => void;
}

const isMac = typeof navigator !== "undefined" && /Mac|iPod|iPhone|iPad/.test(navigator.platform);
const mod = isMac ? "⌘" : "Ctrl";

export function ShortcutHelp({ onClose }: Props) {
  const { t } = useLang();

  return (
    <div
      className="shortcut-help-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcut-help-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div className="shortcut-help">
        <div className="shortcut-help-header">
          <h2 id="shortcut-help-title">{t("shortcutHelpTitle")}</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label={t("shortcutEsc")}>
            Esc
          </button>
        </div>
        <dl className="shortcut-help-list">
          <dt>{mod}+N</dt>
          <dd>{t("shortcutNewTask")}</dd>
          <dt>{mod}+F</dt>
          <dd>{t("shortcutSearch")}</dd>
          <dt>{mod}+/</dt>
          <dd>{t("shortcutHelp")}</dd>
          <dt>1</dt>
          <dd>{t("shortcutFilterAll")}</dd>
          <dt>2</dt>
          <dd>{t("shortcutFilterActive")}</dd>
          <dt>3</dt>
          <dd>{t("shortcutFilterToday")}</dd>
          <dt>4</dt>
          <dd>{t("shortcutFilterCompleted")}</dd>
          <dt>↑ / ↓</dt>
          <dd>{t("shortcutTaskUp")} / {t("shortcutTaskDown")}</dd>
          <dt>Enter</dt>
          <dd>{t("shortcutTaskToggle")}</dd>
          <dt>Delete / Backspace</dt>
          <dd>{t("shortcutTaskDelete")}</dd>
          <dt>Esc</dt>
          <dd>{t("shortcutEsc")}</dd>
        </dl>
      </div>
    </div>
  );
}
