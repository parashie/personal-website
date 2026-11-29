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
