const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const BASE_PATH = "/mapa-vcelareni-web";
const htmlFiles = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if ([".git", "node_modules", "docs"].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.endsWith(".html")) htmlFiles.push(full);
  }
}

function targetFor(href) {
  if (!href.startsWith("/") || href.startsWith("//")) return null;
  let clean = href.split("#")[0].split("?")[0];
  if (clean.startsWith(`${BASE_PATH}/`)) clean = clean.slice(BASE_PATH.length);
  else if (clean === BASE_PATH) clean = "/";
  else if (clean !== "/" && !clean.startsWith(`${BASE_PATH}/`)) return null;
  if (!clean || clean === "/") return path.join(ROOT, "index.html");
  if (clean.endsWith("/")) return path.join(ROOT, clean, "index.html");
  return path.join(ROOT, clean);
}

walk(ROOT);
const missing = [];
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  const links = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  for (const href of links) {
    const target = targetFor(href);
    if (target && !fs.existsSync(target)) {
      missing.push(`${path.relative(ROOT, file)} -> ${href}`);
    }
  }
}

if (missing.length) {
  console.error(`Broken links: ${missing.length}`);
  for (const item of missing.slice(0, 50)) console.error(item);
  process.exit(1);
}

console.log(`Checked ${htmlFiles.length} HTML files, 0 broken internal links.`);
