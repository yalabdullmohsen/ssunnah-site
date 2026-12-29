#!/usr/bin/env node
// علامة تعارض دمج منسية في التنسيق أو القالب لا يكشفها فحص آخر (2026-12-29: مرت 34 فحصًا وهي في site.css).
import { execFileSync } from "node:child_process";
const root = new URL("..", import.meta.url);
let hits = "";
try { hits = execFileSync("git", ["grep", "-nIE", "^(<{7}|>{7}) "], { cwd: root, encoding: "utf8" }); }
catch (e) { if (e.status !== 1) throw e; }   // 1 = لا نتائج
if (hits) { console.error(`علامات تعارض لم تُحل:\n${hits.slice(0, 1500)}`); process.exit(1); }
console.log("لا علامات تعارض");
