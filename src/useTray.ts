import { useEffect } from "react";

/** 在 Tauri 环境下创建系统托盘：显示主窗口、退出 */
export function useTray() {
  useEffect(() => {
    if (typeof window === "undefined" || !("__TAURI__" in window)) return;

    const setup = async () => {
      try {
        const { getCurrentWindow } = await import("@tauri-apps/api/window");
        const { TrayIcon } = await import("@tauri-apps/api/tray");
        const { Menu } = await import("@tauri-apps/api/menu");
        const { getApp, defaultWindowIcon } = await import("@tauri-apps/api/app");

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
                getApp().exit(0);
              },
            },
          ],
        });

        await TrayIcon.new({
          icon: await defaultWindowIcon(),
          menu,
          menuOnLeftClick: false,
          tooltip: "OpenTodo",
          action: (event: { type: string; button: string }) => {
            if (event.type === "Click" && event.button === "Left") {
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
