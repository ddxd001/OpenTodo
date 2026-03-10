import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import zh from "./locales/zh";
import en from "./locales/en";

const LOCALE_KEY = "opentodo_lang";

export type Lang = "zh" | "en";
const messages: Record<Lang, Record<string, string>> = { zh, en };

type MessageKey = keyof typeof zh;

const LangContext = createContext<{
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: MessageKey) => string;
} | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const s = localStorage.getItem(LOCALE_KEY);
      return s === "en" ? "en" : "zh";
    } catch {
      return "zh";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(LOCALE_KEY, lang);
    } catch {}
  }, [lang]);

  const t = useCallback(
    (key: MessageKey) => messages[lang][key] ?? messages.zh[key] ?? key,
    [lang]
  );

  return (
    <LangContext.Provider value={{ lang, setLang: setLangState, t }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be used within LangProvider");
  return ctx;
}
