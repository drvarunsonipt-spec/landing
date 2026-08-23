(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    var root = document.documentElement;
    var themeButton = document.getElementById("themeBtn");
    var menuButton = document.getElementById("menuBtn");
    var menu = document.getElementById("mobileMenu");
    var header = document.querySelector(".site-header");
    var year = document.getElementById("year");
    if (year) year.textContent = String(new Date().getFullYear());
    function setTheme(theme) {
      root.setAttribute("data-theme", theme);
      if (themeButton) themeButton.setAttribute("aria-label", "Switch to " + (theme === "dark" ? "light" : "dark") + " mode");
      try { localStorage.setItem("theme", theme); } catch (e) { }
    }
    if (themeButton) themeButton.addEventListener("click", function () {
      setTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark");
    });
    function setMenu(open) {
      if (!menuButton || !menu) return;
      root.classList.toggle("menu-open", open);
      menuButton.setAttribute("aria-expanded", open ? "true" : "false");
      menu.setAttribute("aria-hidden", open ? "false" : "true");
    }
    if (menuButton) menuButton.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
    if (menu) menu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (event) { if (event.key === "Escape") setMenu(false); });
    function syncHeader() { if (header) header.classList.toggle("scrolled", window.scrollY > 24); }
    syncHeader();
    window.addEventListener("scroll", syncHeader, { passive: true });
  });
})();
