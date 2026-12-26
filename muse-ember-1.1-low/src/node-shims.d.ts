// Minimal ambient declarations so the static server compiles with only
// TypeScript installed (no @types/node dependency).
declare const process: { cwd(): string; env: Record<string, string | undefined> };
declare const console: { log(...args: unknown[]): void; error(...args: unknown[]): void };

declare module "node:http" {
  const http: any;
  export = http;
}
declare module "node:fs" {
  const fs: any;
  export = fs;
}
declare module "node:path" {
  const path: any;
  export = path;
}
declare module "node:url" {
  const url: any;
  export = url;
}
