/* Theme, navigation and footer behaviour for the content pages.
   The landing and booking pages load script.js instead, which does all of this
   plus the motion engine and the booking form. */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    var root = document.documentElement;
    var themeButton = document.getElementById("themeBtn");
    var menuButton = document.getElementById("menuBtn");
    var menu = document.getElementById("mobileMenu");
    var header = document.querySelector(".site-header");
    var year = document.getElementById("year");
    var themeMeta = document.querySelector('meta[name="theme-color"]');
    if (year) year.textContent = String(new Date().getFullYear());

    function setTheme(theme) {
      root.setAttribute("data-theme", theme);
      if (themeButton) themeButton.setAttribute("aria-label", "Switch to " + (theme === "dark" ? "light" : "dark") + " mode");
      // Keeps the browser chrome in step with the page, same as script.js does.
      if (themeMeta) themeMeta.content = theme === "dark" ? "#070D1F" : "#F5F8FB";
      try { localStorage.setItem("theme", theme); } catch (e) { }
    }
    setTheme(root.getAttribute("data-theme") === "light" ? "light" : "dark");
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

    /* CTA attribution. The landing page can keep the source in a variable
       because its booking form is on the same page; every other page reaches
       the form by navigating, which throws the variable away — so the source
       rides along in the URL and initApptForm() picks it back up. */
    document.querySelectorAll("a[data-cta]").forEach(function (link) {
      var href = link.getAttribute("href") || "";
      if (href.indexOf("book.html") !== 0 || href.indexOf("src=") !== -1) return;
      link.setAttribute("href", href + (href.indexOf("?") === -1 ? "?" : "&") +
        "src=" + encodeURIComponent(link.getAttribute("data-cta") || "direct"));
    });

    function syncHeader() { if (header) header.classList.toggle("scrolled", window.scrollY > 24); }
    syncHeader();
    window.addEventListener("scroll", syncHeader, { passive: true });
  });
})();
