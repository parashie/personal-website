// ---------- Light / dark theme ----------
// Runs right away (before the page is drawn) so a saved theme
// is applied without flashing the other one first.
const root = document.documentElement;
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

function savedTheme() {
  try {
    return localStorage.getItem("theme");
  } catch {
    return null;
  }
}

const saved = savedTheme();
if (saved === "light" || saved === "dark") {
  root.dataset.theme = saved;
}

function isDark() {
  if (root.dataset.theme) return root.dataset.theme === "dark";
  return systemDark.matches;
}

// ---------- Everything that needs the page loaded ----------
document.addEventListener("DOMContentLoaded", () => {
  // Theme button
  const themeButton = document.querySelector("[data-theme-toggle]");

  function updateThemeButton() {
    themeButton.setAttribute("aria-pressed", String(isDark()));
  }

  themeButton.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Storage blocked (e.g. private mode): the choice lasts until the page closes.
    }
    updateThemeButton();
  });

  // If the visitor hasn't picked a theme, follow their device when it changes.
  systemDark.addEventListener("change", updateThemeButton);
  updateThemeButton();

  // Work me / real me switch
  const buttons = document.querySelectorAll("[data-show]");

  function show(name) {
    for (const button of buttons) {
      const id = button.dataset.show;
      document.getElementById(id).hidden = id !== name;
      button.setAttribute("aria-pressed", String(id === name));
    }
  }

  for (const button of buttons) {
    button.addEventListener("click", () => show(button.dataset.show));
  }

  show("work");
});
