/*
 * on_air_neo/globals.d.ts — 宿主运行时的全局声明（编译期用，非运行时代码）
 * 对应 on_air.js 里直接用到的 complete / Tools / OkHttp 等宿主注入对象。
 */
declare function complete(value: any): void;
declare const Tools: any;
declare const OkHttp: any;
