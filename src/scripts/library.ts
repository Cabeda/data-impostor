// Article-relative anchors survive changes in font, viewport and cover height.
interface Entry {
  path: string;
  title: string;
  percent: number;
  block?: number;
  offset?: number;
  audio?: { index: number; text: string };
  bookmarked?: boolean;
  cleared?: boolean;
}

const key = "di:library:v1";
let active: Entry | undefined;
let article: HTMLElement | null;
let ignoreScrollAt: number | undefined;
let pending: number | undefined;

function entries(): Entry[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value.filter(row =>
      typeof row?.path === "string" && row.path.startsWith("/blog/") &&
      typeof row.title === "string" && Number.isFinite(row.percent)
    ) : [];
  } catch { return []; }
}

function persist(entry: Entry) {
  const others = entries().filter(row => row.path !== entry.path);
  let count = 1;
  try {
    localStorage.setItem(key, JSON.stringify([entry, ...others.filter(row => row.bookmarked || count++ < 30)]));
    return true;
  } catch { return false; }
}

function blocks() {
  return Array.from(article?.children ?? []).filter((el): el is HTMLElement =>
    el instanceof HTMLElement && !el.matches("button, script, style, [hidden]"));
}

export function saveAudio(el: HTMLElement, index: number, text: string) {
  if (!active || !article) return;
  const block = blocks().findIndex(node => node.contains(el));
  const rect = article.getBoundingClientRect();
  const fraction = (el.getBoundingClientRect().top - rect.top) / rect.height;
  Object.assign(active, {
    block, offset: 0, audio: { index, text: text.slice(0, 256) },
    percent: Math.min(99, Math.max(1, Math.round(100 * fraction))),
  });
  persist(active);
}

export function finishAudio() {
  if (!active) return;
  active.percent = 100;
  delete active.audio;
  persist(active);
}

export function resumeAudio() {
  if (!active || active.percent === 100 || active.block === undefined) return;
  return {
    el: blocks()[active.block] ?? null,
    index: active.audio?.index ?? -1,
    text: active.audio?.text ?? "",
  };
}

function record() {
  pending = undefined;
  if (!active || !article || document.documentElement.dataset.listen === "on") return;
  const rect = article.getBoundingClientRect();
  const line = innerHeight * 0.25;
  if (rect.top > line) return;
  const items = blocks();
  const block = items.findIndex(node => node.getBoundingClientRect().bottom > line);
  const target = items[block]?.getBoundingClientRect();
  active.percent = rect.bottom <= innerHeight ? 100 :
    Math.max(1, Math.min(99, Math.round(100 * (line - rect.top) / rect.height)));
  active.block = block;
  active.offset = target ? Math.max(0, (line - target.top) / target.height) : 0;
  delete active.audio;
  persist(active);
}

function flush() {
  if (pending !== undefined) {
    clearTimeout(pending);
    record();
  }
}

function renderLibrary(rows: Entry[]) {
  const root = document.querySelector<HTMLElement>("[data-library]");
  if (!root || !rows.length) return;
  root.hidden = false;
  const add = (where: string, entry: Entry) => {
    const link = document.createElement("a");
    link.href = entry.path;
    link.textContent = entry.title + (entry.percent === 100 ? " · Finished" : entry.percent ? " · " + entry.percent + "%" : "");
    root.querySelector(where)?.append(link);
  };
  const last = rows.find(row => row.percent > 0 && row.percent < 100);
  if (last) {
    root.querySelector("[data-continue]")?.removeAttribute("hidden");
    add("[data-continue]", last);
    const audio = document.createElement("a");
    audio.href = last.path + "#listen";
    audio.textContent = "Resume listening";
    root.querySelector("[data-continue]")?.append(audio);
  }
  for (const row of rows) {
    if (row.bookmarked) {
      root.querySelector("[data-bookmarks]")?.removeAttribute("hidden");
      add("[data-bookmarks]", row);
    }
    if (!row.cleared) add("[data-history]", row);
  }
  const history = root.querySelector("[data-history]")?.closest("details");
  if (history) history.hidden = rows.every(row => row.cleared);
  root.querySelector("button")?.addEventListener("click", () => {
    try {
      localStorage.setItem(key, JSON.stringify(rows.filter(row => row.bookmarked)
        .map(({ path, title }) => ({ path, title, bookmarked: true, cleared: true, percent: 0 }))));
      root.hidden = true;
      if (rows.some(row => row.bookmarked)) location.reload();
    } catch { /* Storage is disabled. */ }
  });
}

function setup() {
  const rows = entries();
  ignoreScrollAt = undefined;
  article = document.getElementById("post-content");
  if (!article) return renderLibrary(rows);
  const path = location.pathname.replace(/\/?$/, "/");
  active = rows.find(row => row.path === path) ?? { path, title: document.title, percent: 0 };
  delete active.cleared;
  const button = document.querySelector<HTMLButtonElement>("[data-bookmark]");
  if (button && persist(active)) {
    const sync = () => {
      button.hidden = false;
      button.textContent = active?.bookmarked ? "Bookmarked" : "Bookmark";
      button.setAttribute("aria-pressed", String(Boolean(active?.bookmarked)));
    };
    sync();
    button.onclick = () => {
      if (!active) return;
      active.bookmarked = !active.bookmarked;
      if (!persist(active)) active.bookmarked = !active.bookmarked;
      sync();
    };
  }
  if ((location.hash && location.hash !== "#listen") || scrollY > 0) return;
  const target = resumeAudio()?.el?.getBoundingClientRect();
  if (target) {
    const audio = active.audio;
    scrollBy({ top: target.top + (active.offset ?? 0) * target.height - innerHeight * 0.25, behavior: "instant" });
    if (audio) ignoreScrollAt = scrollY;
  }
}

document.addEventListener("astro:page-load", setup);
document.addEventListener("astro:before-swap", () => {
  flush();
  active = undefined;
  article = null;
});
window.addEventListener("scroll", () => {
  if (scrollY === ignoreScrollAt) return;
  ignoreScrollAt = undefined;
  if (!active || document.documentElement.dataset.listen === "on") return;
  clearTimeout(pending);
  pending = window.setTimeout(record, 180);
}, { passive: true });
window.addEventListener("pagehide", flush);
document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
