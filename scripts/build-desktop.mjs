#!/usr/bin/env node

/**
 * 简单的跨平台打包脚本。
 *
 * 交互式选择目标平台，然后调用:
 * - tauri build                (当前平台 / 默认)
 * - tauri build -t x86_64-pc-windows-msvc
 * - tauri build -t x86_64-unknown-linux-gnu
 * - tauri build -t universal-apple-darwin
 *
 * 注意：真正跨平台打包需要对应的 Rust target 和交叉编译环境，
 * 本脚本只是帮你统一命令。
 */

import { spawn } from "node:child_process";
import readline from "node:readline";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const PLATFORM_MAP = {
  macos: {
    label: "macOS (universal-apple-darwin)",
    target: "universal-apple-darwin",
  },
  windows: {
    label: "Windows x64 (x86_64-pc-windows-msvc)",
    target: "x86_64-pc-windows-msvc",
  },
  linux: {
    label: "Linux x64 (x86_64-unknown-linux-gnu)",
    target: "x86_64-unknown-linux-gnu",
  },
};

function ask(question) {
  return new Promise((resolve) => rl.question(question, resolve));
}

async function main() {
  console.log("选择要打包的平台：");
  console.log("  1) 当前平台默认打包");
  console.log(`  2) macOS  (target: ${PLATFORM_MAP.macos.target})`);
  console.log(`  3) Windows (target: ${PLATFORM_MAP.windows.target})`);
  console.log(`  4) Linux   (target: ${PLATFORM_MAP.linux.target})`);
  const answer = (await ask("请输入数字 (1-4): ")).trim();

  let args = ["build"];

  if (answer === "2") {
    args.push("-t", PLATFORM_MAP.macos.target);
  } else if (answer === "3") {
    args.push("-t", PLATFORM_MAP.windows.target);
  } else if (answer === "4") {
    args.push("-t", PLATFORM_MAP.linux.target);
  } else if (answer !== "1") {
    console.log("已取消。");
    rl.close();
    process.exit(0);
    return;
  }

  rl.close();

  console.log(`\n> 运行: tauri ${args.join(" ")}\n`);

  const child = spawn("tauri", args, {
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  child.on("exit", (code) => {
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

