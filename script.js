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

// ---------- Intro screen ----------
// Show only the name and the "Get to know me" button, but only until the
// visitor has clicked it once; after that, later visits open the full page.
// Added here (not in the HTML) so visitors without JavaScript see the whole page.
function introSeen() {
  try {
    return localStorage.getItem("introSeen") === "yes";
  } catch {
    return false;
  }
}

// ---------- Section links ----------
// /#work and /#real open that section directly, and an interest's id opens
// Personal with that tab selected (/#music, /#concerts, /#photography, /#books).
// The interests aren't known until the page has loaded, so this early check only
// asks whether the URL names anything at all.
function linkInUrl() {
  return location.hash.length > 1; // "#books" -> true, "" or "#" -> false
}

// Someone following a link to a section wants that content, so skip the intro for them.
if (!introSeen() && !linkInUrl()) {
  root.classList.add("intro");
}

// ---------- Everything that needs the page loaded ----------
document.addEventListener("DOMContentLoaded", () => {
  // "Get to know me" reveals the rest of the page.
  const introButton = document.querySelector("[data-intro-button]");
  introButton.addEventListener("click", () => {
    root.classList.remove("intro");
    try {
      localStorage.setItem("introSeen", "yes");
    } catch {
      // Storage blocked (e.g. private mode): they'll see the intro again next time.
    }
    document.querySelector('[data-show="work"]').focus();
  });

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

  // Work / Personal switch
  // (Their ids are "work" and "real": "real" is from when it was called "The real me",
  // kept so links to /#real that were already shared still work.)
  const buttons = document.querySelectorAll("[data-show]");

  function show(name) {
    // Lets CSS change things outside the sections, like the Spotify line or box under the name.
    root.dataset.view = name;

    for (const button of buttons) {
      const id = button.dataset.show;
      document.getElementById(id).hidden = id !== name;
      button.setAttribute("aria-pressed", String(id === name));
    }
  }

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const name = button.dataset.show;
      show(name);

      // Put the section in the address bar (/#real), so copying the URL shares this
      // section and the back button returns to the other one. pushState changes the
      // URL without jumping the page down to the section.
      if (location.hash !== "#" + name) {
        history.pushState(null, "", "#" + name);
      }
    });
  }

  movePastShows();
  const interests = setUpInterests();

  // Shows whatever the URL names: #work, #real, or an interest like #books
  // (Personal, with that tab selected). Anything else shows Work.
  // Returns true if the URL named something it could show.
  function openFromUrl() {
    const name = location.hash.slice(1); // "#books" -> "books"

    if (name === "work" || name === "real") {
      show(name);
      // Plain #real shows the first tab, so the back button from #books to #real
      // goes back to Music, like it looked before.
      if (name === "real") interests.selectFirst();
      return true;
    }

    if (interests.select(name)) {
      show("real");
      return true;
    }

    show("work");
    return false;
  }

  // On load: open what the URL asks for, or Work by default.
  if (openFromUrl()) {
    // The browser may have tried to scroll there before the other sections were hidden,
    // so scroll again now that the layout is final. For an interest, scroll to the top
    // of Personal, so the row of tabs is in view too.
    const target = document.getElementById(location.hash.slice(1));
    (target.closest("#real") ?? target).scrollIntoView();
  }

  // The URL changed without a page load: the back/forward buttons, or a click on
  // a link like <a href="#books">. Show whatever the URL now names.
  window.addEventListener("hashchange", () => {
    if (openFromUrl()) root.classList.remove("intro");
  });

  setUpNowPlaying();
  setUpScrollProgress();
});

// ---------- Scroll progress bar ----------
// A thin bar down the right edge that fills as the page is scrolled.
// Created here (not in the HTML) because it only works with JavaScript.
function setUpScrollProgress() {
  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true"); // purely visual: screen readers skip it
  document.body.append(bar);

  let queued = false;

  function update() {
    queued = false;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    bar.toggleAttribute("data-empty", scrollable <= 0);
    if (scrollable > 0) {
      const progress = Math.min(Math.max(window.scrollY / scrollable, 0), 1);
      bar.style.setProperty("--scroll", progress.toFixed(4));
    }
  }

  // Scrolling can fire many events per frame; redraw at most once per frame.
  function queueUpdate() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener("scroll", queueUpdate, { passive: true });
  window.addEventListener("resize", queueUpdate);
  // The page's height also changes without scrolling: switching tabs, opening a
  // project, closing the intro. Watching the page's size catches all of those.
  new ResizeObserver(queueUpdate).observe(document.body);
  update();
}

// ---------- Personal: one tab per interest ----------
// Builds a tab button for every <section class="interest">, labeled with its <h3>,
// and shows one interest at a time, starting with the first. Adding an interest
// to index.html adds its tab automatically: nothing to change here.
//
// Returns two functions for the section links:
//   select(id): selects the interest with that id; true if one exists, else false.
//   selectFirst(): selects the first interest.
function setUpInterests() {
  const interests = [...document.querySelectorAll(".interest")];

  // One interest (or none) doesn't need tabs, but its link should still work.
  if (interests.length < 2) {
    return {
      select: (id) => interests.some((interest) => interest.id === id),
      selectFirst() {},
    };
  }

  // The row of buttons, styled like the Work / Personal switch.
  const tabs = document.createElement("p");
  tabs.className = "switch interest-tabs";

  const buttons = interests.map((interest) => {
    const heading = interest.querySelector("h3");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = heading.textContent;
    button.setAttribute("aria-controls", interest.id);
    button.addEventListener("click", () => {
      select(interest);
      // Put the interest in the address bar (/#books), like the Work / Personal
      // switch does, so the link can be shared and the back button works.
      if (location.hash !== "#" + interest.id) {
        history.pushState(null, "", "#" + interest.id);
      }
    });
    tabs.append(button);

    // The button now names the interest, so hide the heading from sight
    // (screen readers still read it).
    heading.classList.add("visually-hidden");
    return button;
  });

  interests[0].before(tabs);

  function select(chosen) {
    interests.forEach((interest, i) => {
      interest.hidden = interest !== chosen;
      buttons[i].setAttribute("aria-pressed", String(interest === chosen));
    });
  }

  select(interests[0]);

  return {
    select(id) {
      const chosen = interests.find((interest) => interest.id === id);
      if (chosen) select(chosen);
      return chosen !== undefined;
    },
    selectFirst() {
      select(interests[0]);
    },
  };
}

// ---------- Concerts: keep "Upcoming shows" up to date ----------
// Any upcoming show whose date has passed is moved to the top of
// "Concerts I've been to", so the lists never go stale.
// A show stays "upcoming" for the whole day it's on.
function movePastShows() {
  const upcoming = document.querySelector('[data-shows="upcoming"]');
  const past = document.querySelector('[data-shows="past"]');
  if (!upcoming || !past) return;

  // Today's date in the visitor's time zone, written like the datetime
  // attributes (YYYY-MM-DD). Dates in that format sort correctly as text,
  // so "2026-11-29" < "2026-11-30" works without converting to Date objects.
  const now = new Date();
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  // Upcoming shows are listed soonest first. Putting each past one at the top
  // of the past list in that order leaves the most recent show on top.
  for (const show of upcoming.querySelectorAll("article")) {
    const date = show.querySelector("time")?.getAttribute("datetime");
    if (date && date < today) {
      past.prepend(show);
    }
  }

  // If every upcoming show has happened, say so instead of leaving an empty list.
  const noUpcoming = upcoming.querySelector("[data-no-upcoming]");
  if (noUpcoming) {
    noUpcoming.hidden = upcoming.querySelector("article") !== null;
  }
}

// ---------- Spotify: now playing ----------
// The Worker (in the separate now-playing project) keeps the Spotify secrets
// and returns { isPlaying, title, artist, albumArt, url } as JSON.
const NOW_PLAYING_URL = "https://now-playing.parashie.workers.dev";
// Spotify can't push changes to us, so we ask again every few seconds.
const REFRESH_EVERY_MS = 10 * 1000;

function setUpNowPlaying() {
  // Every element with data-now-playing shows the same song:
  // the one-line version and the box with album art, both under my name.
  const widgets = [...document.querySelectorAll("[data-now-playing]")].map(setUpWidget);
  if (widgets.length === 0) return;

  // The box shows by default. Collapse swaps it for the one-line version, and Expand
  // swaps back. The two buttons are in different elements, and the one just clicked
  // disappears, so move keyboard focus to the other one instead of losing it.
  const expand = document.querySelector("[data-np-expand]");
  const collapse = document.querySelector("[data-np-collapse]");
  if (expand && collapse) {
    collapse.addEventListener("click", () => {
      root.dataset.npCollapsed = "";
      expand.focus();
    });
    expand.addEventListener("click", () => {
      delete root.dataset.npCollapsed;
      collapse.focus();
    });
  }

  let loading = false;

  async function update() {
    if (loading) return; // a slow request is still running; don't start another
    loading = true;

    try {
      // no-store: always ask the Worker, never reuse an old answer from the browser cache.
      const res = await fetch(NOW_PLAYING_URL, { cache: "no-store" });
      if (!res.ok) throw new Error(`Worker returned ${res.status}`);

      const song = await res.json();
      if (!song.title || !song.url?.startsWith("https://open.spotify.com/")) {
        throw new Error("Unexpected response");
      }

      for (const widget of widgets) widget.render(song);
    } catch {
      // Keep showing the last song we got. If we never got one, everything stays hidden.
    } finally {
      loading = false;
    }
  }

  update();

  // Check for a new song every few seconds, but only while the tab is visible,
  // and once right away when the visitor comes back to the tab.
  setInterval(() => {
    if (!document.hidden) update();
  }, REFRESH_EVERY_MS);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) update();
  });
}

// Finds the pieces inside one widget and returns a render(song) function for it.
function setUpWidget(box) {
  const label = box.querySelector("[data-np-label]");
  const link = box.querySelector("[data-np-link]");
  const title = box.querySelector("[data-np-title]");
  const artist = box.querySelector("[data-np-artist]");

  // Only widgets marked data-np-art get album art. The image is created here,
  // not in the HTML, because an <img> needs a src. alt is empty because the
  // title and artist next to it already say what it is.
  let art = null;
  if (box.hasAttribute("data-np-art")) {
    art = document.createElement("img");
    art.alt = "";
    art.width = 64;
    art.height = 64;
    link.prepend(art);
  }

  return {
    render(song) {
      label.textContent = song.isPlaying ? "Now playing" : "Last played";
      title.textContent = song.title;
      artist.textContent = song.artist;
      link.href = song.url;

      if (art) {
        if (song.albumArt) {
          art.src = song.albumArt;
          art.hidden = false;
        } else {
          art.hidden = true;
        }
      }

      box.hidden = false;
    },
  };
}
