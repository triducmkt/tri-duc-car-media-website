// DNA website: tra cứu và kiểm.  npm run dna -- <từ khóa>  |  npm run dna:check
import { readFileSync, readdirSync, existsSync } from "node:fs";
const ROOT = "docs/DNA-WEBSITE.md", MAX = 15 * 1024;
const own = [ROOT, ...readdirSync("docs/dna").map((f) => `docs/dna/${f}`)];
const read = (f) => readFileSync(f, "utf8");
const linked = [...new Set([...read(ROOT).matchAll(/`((?:docs|design)\/[^`]+\.md)`/g)].map((m) => m[1]))];
const fold = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();
const args = process.argv.slice(2);

if (args[0] === "--check") {
  const bad = [];
  for (const f of own) {
    const size = Buffer.byteLength(read(f));
    if (size > MAX) bad.push(`${f}: ${(size / 1024).toFixed(1)} KB, vượt 15 KB, cần tách theo mảng`);
    if (f !== ROOT && !linked.includes(f)) bad.push(`${f}: chưa có trong mục lục`);
    for (const [, p] of read(f).matchAll(/`((?:docs|design|scripts)\/[^`<]+\.\w+)`/g)) if (!existsSync(p)) bad.push(`${f}: trỏ tới file không có: ${p}`);
  }
  const ids = own.flatMap((f) => [...read(f).matchAll(/^\| ([UBA]\d+) \|/gm)].map((m) => m[1]));
  for (const id of new Set(ids)) if (ids.filter((x) => x === id).length > 1) bad.push(`Trùng mã ${id}`);
  for (const [, a, x, b] of read("docs/dna/so-yeu-cau.md").matchAll(/\b([UBA])(\d+)(?:–[UBA]?(\d+))?/g))
    for (let i = +x; i <= +(b || x); i++) if (!ids.includes(a + i)) bad.push(`Sổ yêu cầu trỏ tới mã không có: ${a + i}`);
  console.log(bad.length ? bad.join("\n") : `DNA đạt: ${own.length} file, ${ids.length} quy tắc, ${linked.length} mục trong mục lục`);
  process.exit(bad.length ? 1 : 0);
}
if (!args.length) {
  for (const f of new Set([...own, ...linked])) console.log(`${(Buffer.byteLength(read(f)) / 1024).toFixed(1).padStart(5)} KB  ${f}`);
  process.exit(0);
}
const words = args.map(fold);
let hits = 0;
for (const f of new Set([...own, ...linked])) {
  let head = "";
  read(f).split("\n").forEach((line, i) => {
    if (/^#/.test(line)) head = line.replace(/^#+ /, "");
    if (words.every((w) => fold(line).replace(/-/g, "").includes(w.replace(/-/g, "")))) { hits++; console.log(`${f}:${i + 1}  [${head}]\n   ${line.trim().slice(0, 260)}`); }
  });
}
console.log(hits ? `${hits} dòng` : "Không thấy. Thử từ khác.");
