/* Injecte footer.html dans <footer id="site-footer"> sur chaque page. */
(function () {
  var el = document.getElementById("site-footer");
  if (!el) return;
  fetch("footer.html")
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (html) { el.innerHTML = html; })
      .catch(function () {});
})();

/* Vercel Web Analytics (chargé sur toutes les pages via footer.js). */
window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
(function () {
  var s = document.createElement("script");
  s.defer = true;
  s.src = "/_vercel/insights/script.js";
  document.head.appendChild(s);
})();