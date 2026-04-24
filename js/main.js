const toggle = document.getElementById("theme-toggle");

toggle.textContent = document.body.classList.contains("dark") ? "☀️" : "🌙";

toggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
});

// cargar preferencia
if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark");
}

// toggle + guardar
toggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");

  if (document.body.classList.contains("dark")) {
    localStorage.setItem("theme", "dark");
  } else {
    localStorage.setItem("theme", "light");
  }
});

if (!localStorage.getItem("theme")) {
  if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
    document.body.classList.add("dark");
  }
}

