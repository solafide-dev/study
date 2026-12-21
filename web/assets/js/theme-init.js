// Runs before the page is drawn so the reader's chosen theme does not flash. A plain script, not a module.
(function () {
  try {
    var t = localStorage.getItem("study.theme");
    if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
  } catch (e) {}
})();
