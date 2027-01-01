import { prefetch } from "astro:prefetch";

// Article changes require an explicit link activation. Leave arrow keys
// available for scrolling technical examples and operating the player.
function warmNeighbors() {
  document.querySelectorAll<HTMLAnchorElement>(".reader-pager a").forEach(link => prefetch(link.href));
}

export function initReaderNavigation() {
  warmNeighbors();
  document.addEventListener("astro:page-load", warmNeighbors);
}
