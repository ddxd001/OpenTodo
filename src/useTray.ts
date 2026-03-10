import { useEffect } from "react";
import type { TrayIconEvent } from "@tauri-apps/api/tray";

/** 在 Tauri 环境下创建系统托盘：显示主窗口、退出 */
export function useTray() {
  useEffect(() => {
    if (typeof window === "undefined" || !("__TAURI__" in window)) return;

    const setup = async () => {
      try {
        const { getCurrentWindow } = await import("@tauri-apps/api/window");
        const { TrayIcon } = await import("@tauri-apps/api/tray");
        const { Menu } = await import("@tauri-apps/api/menu");
        const { defaultWindowIcon } = await import("@tauri-apps/api/app");
        const { invoke } = await import("@tauri-apps/api/core");

        const win = getCurrentWindow();

        const menu = await Menu.new({
          items: [
            {
              id: "show",
              text: "显示主窗口",
              action: () => {
                win.show();
                win.setFocus();
              },
            },
            {
              id: "quit",
              text: "退出",
              action: () => {
                void invoke("exit_app");
              },
            },
          ],
        });

        const icon = await defaultWindowIcon();
        await TrayIcon.new({
          icon: icon ?? undefined,
          menu,
          menuOnLeftClick: false,
          tooltip: "OpenTodo",
          action: (event: TrayIconEvent) => {
            if (event.type === "Click" && "button" in event && event.button === "Left") {
              win.show();
              win.setFocus();
            }
          },
        });
      } catch {
        // 无托盘权限或非桌面环境时忽略
      }
    };

    setup();
  }, []);
}
