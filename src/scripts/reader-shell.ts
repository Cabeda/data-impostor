import { chapterIndex } from "../lib/reader-chapters";

interface Elements {
  header: HTMLElement | null;
  hero: HTMLElement | null;
  sheet: HTMLElement | null;
  contentsToggle: HTMLElement | null;
  article: HTMLElement | null;
  headings: HTMLElement[];
  links: HTMLElement[];
  labels: HTMLElement[];
  progressBars: HTMLElement[];
  minutesLeft: HTMLElement[];
  readMin: number;
  hasHero: boolean;
}

let elements: Elements | null = null;
let started = false;
let ticking = false;
let currentChapter = -1;
let previousY = 0;
let lastFocus: HTMLElement | null = null;

function query(): Elements {
  const article = document.getElementById("post-content");
  const hero = document.querySelector<HTMLElement>(".reader-hero");
  return {
    header: document.querySelector<HTMLElement>("[data-reader-header]"),
    hero,
    sheet: document.querySelector<HTMLElement>("[data-contents-sheet]"),
    contentsToggle: document.querySelector<HTMLElement>("[data-contents-toggle]"),
    article,
    headings: article ? Array.from(article.querySelectorAll<HTMLElement>("h2")) : [],
    links: Array.from(document.querySelectorAll<HTMLElement>("[data-chapter-link]")),
    labels: Array.from(document.querySelectorAll<HTMLElement>("[data-chapter-label]")),
    progressBars: Array.from(document.querySelectorAll<HTMLElement>("[data-progress]")),
    minutesLeft: Array.from(document.querySelectorAll<HTMLElement>("[data-minutes-left]")),
    readMin: Number(article?.dataset.readMinutes || 1),
    hasHero: !!hero?.classList.contains("has-image"),
  };
}

function bind() {
  elements = query();
  currentChapter = -1;
  previousY = window.scrollY;
  document.body.style.overflow = "";
  onScroll();
}

function scrollProgress(el: Elements): number {
  if (!el.article) return 0;
  const rect = el.article.getBoundingClientRect();
  const total = Math.max(1, rect.height - window.innerHeight * 0.45);
  return Math.min(1, Math.max(0, (window.innerHeight * 0.35 - rect.top) / total));
}

function onScroll() {
  const el = elements;
  if (!el?.article) return;

  // Read pass: all measurements before any writes.
  const progress = scrollProgress(el);
  const tops = el.headings.map((heading) => heading.getBoundingClientRect().top);
  const index = chapterIndex(tops, window.innerHeight * 0.35);
  const solid = !el.hasHero || !el.hero || window.scrollY > el.hero.offsetHeight - 80;
  const minutes = `${Math.max(1, Math.ceil(el.readMin * (1 - progress)))} min left`;

  // Write pass.
  el.progressBars.forEach((bar) => {
    bar.style.width = `${(progress * 100).toFixed(1)}%`;
  });
  el.minutesLeft.forEach((node) => {
    node.textContent = minutes;
  });
  if (el.header) {
    el.header.dataset.solid = String(solid);
    const y = window.scrollY;
    if (y < 100 || Math.abs(y - previousY) > 12) {
      el.header.toggleAttribute("data-immersive", y > 100 && y > previousY &&
        !el.header.querySelector("details[open], [aria-expanded=true]"));
      previousY = y;
    }
  }
  if (currentChapter === index) return;
  el.labels.forEach((node) => {
    node.textContent = `${String(index + 1).padStart(2, "0")} · ${el.headings[index]?.textContent ?? ""}`;
  });
  el.links.forEach((link) => {
    link.classList.toggle("is-current", Number(link.dataset.chapterLink) === index);
  });
  currentChapter = index;
}

function requestScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    onScroll();
    ticking = false;
  });
}

function openSheet() {
  const el = elements;
  if (!el?.sheet) return;
  lastFocus = document.activeElement as HTMLElement;
  el.sheet.classList.add("is-open");
  el.header?.removeAttribute("data-immersive");
  el.sheet.setAttribute("aria-hidden", "false");
  el.contentsToggle?.setAttribute("aria-expanded", "true");
  document.body.style.overflow = "hidden";
  el.sheet.querySelector<HTMLElement>(".contents-close")?.focus();
}

function closeSheet() {
  const el = elements;
  if (!el?.sheet?.classList.contains("is-open")) return;
  el.sheet.classList.remove("is-open");
  el.sheet.setAttribute("aria-hidden", "true");
  el.contentsToggle?.setAttribute("aria-expanded", "false");
  document.body.style.overflow = "";
  lastFocus?.focus?.();
}

function toggleSheet() {
  if (elements?.sheet?.classList.contains("is-open")) closeSheet();
  else openSheet();
}

function onClick(event: MouseEvent) {
  const target = event.target as HTMLElement;
  if (target.closest("#post-content") && !target.closest("a, button, input, summary, select") &&
      !document.documentElement.dataset.listen && window.getSelection()?.isCollapsed) {
    elements?.header?.toggleAttribute("data-immersive");
  }
  if (target.closest("[data-contents-close]")) return closeSheet();
  if (target.closest("[data-contents-toggle]")) return toggleSheet();
  if (target.closest("[data-chapter-link]")) closeSheet();
  const menuLink = target.closest(".reader-menu a");
  if (menuLink) {
    const menu = menuLink.closest(".reader-menu");
    if (menu) menu.removeAttribute("open");
  }
}

function onKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement;
  if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
  const sheet = elements?.sheet;
  if (event.key === "Tab" && sheet?.classList.contains("is-open")) {
    const controls = sheet.querySelectorAll<HTMLElement>("button,a[href]");
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (document.activeElement === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
    return;
  }
  const tag = target?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (event.key === "Escape") return closeSheet();
  if (!event.repeat && !event.shiftKey && event.key === "c" && target?.isContentEditable !== true) {
    toggleSheet();
  }
}

/** Bind once per page; rebind node lists when Astro swaps the body. */
export function initReaderShell() {
  bind();
  if (started) return;
  started = true;
  window.addEventListener("scroll", requestScroll, { passive: true });
  window.addEventListener("resize", requestScroll);
  document.addEventListener("click", onClick);
  document.addEventListener("keydown", onKeydown);
  document.addEventListener("astro:page-load", bind);
}
