// Fills the "Latest writing" and "Latest videos" lists in README.md from
// davidasaolu.dev/api/latest. Run daily by .github/workflows/update-readme.yml.
import { readFile, writeFile } from "node:fs/promises";

const SOURCE = { blog: "Blog", dev: "DEV", fcc: "freeCodeCamp" };
const month = (iso) => new Date(iso).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
const esc = (s) => s.replace(/([\[\]|*_`])/g, "\\$1");

const res = await fetch("https://davidasaolu.dev/api/latest", { headers: { "User-Agent": "dha-stix README updater" } });
if (!res.ok) throw new Error(`davidasaolu.dev/api/latest answered ${res.status}`);
const { generatedAt, articles, videos } = await res.json();

// Never publish an out-of-date copy: fail the run and leave the README alone.
const age = Date.now() - Date.parse(generatedAt);
console.log(`Feed built ${generatedAt} (cache: ${res.headers.get("x-vercel-cache")}); newest article ${articles[0]?.date}, newest video ${videos[0]?.date}`);
if (!(age < 60 * 60 * 1000)) throw new Error("The feed is out of date, so the README was not changed");

const writing = articles.map((a) => `- [${esc(a.title)}](${a.url})<br /><sub>${SOURCE[a.source] ?? a.source} · ${month(a.date)}</sub>`);
const watching = videos.map(
  (v) => `- [${esc(v.title)}](${v.url})<br /><sub>${month(v.date)}${v.views != null ? ` · ${v.views.toLocaleString("en-US")} views` : ""}</sub>`,
);

const fill = (text, name, lines) => {
  if (!lines.length) return text; // keep the last good list if a feed is empty
  const pattern = new RegExp(`(<!-- ${name}:START -->)[\\s\\S]*?(<!-- ${name}:END -->)`);
  return text.replace(pattern, `$1\n${lines.join("\n")}\n$2`);
};

const before = await readFile("README.md", "utf8");
const after = fill(fill(before, "WRITING", writing), "VIDEOS", watching);
if (after !== before) {
  await writeFile("README.md", after);
  console.log("README updated");
} else {
  console.log("No changes");
}
