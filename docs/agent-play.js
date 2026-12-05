"use strict";
const requested = new URLSearchParams(location.search).get("lang");
const english =
  requested === "en" ||
  (requested !== "zh" && /^en\b/i.test(navigator.language));
document.documentElement.lang = english ? "en" : "zh-CN";
if (english) {
  for (const el of document.querySelectorAll("[data-en]"))
    el.textContent = el.dataset.en;
  for (const el of document.querySelectorAll("[data-en-label]"))
    el.setAttribute("aria-label", el.dataset.enLabel);
  document.querySelector('meta[name="description"]').content =
    "A self-hosted retro system for people and Agents. Bring your own collection or homebrew, and watch an Agent play an original GBA game.";
}
const language = document.getElementById("language");
language.textContent = english ? "中文" : "English";
language.lang = language.hreflang = english ? "zh-CN" : "en";
function updateLanguageLink() {
  language.href = "?lang=" + (english ? "zh" : "en") + location.hash;
}
updateLanguageLink();
window.addEventListener("hashchange", updateLanguageLink);

const video = document.getElementById("film");
for (const track of video.textTracks) {
  track.mode =
    track.language === (english ? "en" : "zh-CN") ? "showing" : "disabled";
}
function playAt(time) {
  if (time !== undefined) video.currentTime = time;
  video.scrollIntoView({ block: "center" });
  video.focus({ preventScroll: true });
  video.play().catch(() => {
    /* The native play control remains available. */
  });
}
document.getElementById("watch").addEventListener("click", (event) => {
  event.preventDefault();
  playAt(video.ended ? 0 : undefined);
});
for (const link of document.querySelectorAll("[data-seek]")) {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    playAt(Number(link.dataset.seek));
  });
}

const copy = document.getElementById("copy-task");
copy.hidden = false;
copy.addEventListener("click", async () => {
  const task = document.getElementById("task-text");
  const status = document.getElementById("copy-status");
  try {
    await navigator.clipboard.writeText(task.textContent);
    status.textContent = copy.textContent = english ? "Copied" : "已复制";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(task);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = copy.textContent = english
      ? "Selected · use Copy"
      : "已选中，请复制";
  }
});
