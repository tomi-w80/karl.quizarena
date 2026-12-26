// Alte Browser, vor allem auf älteren Fernsehern: fehlende Kleinigkeiten nachrüsten, sonst eine verständliche Meldung zeigen.
(function () {
  if (!String.prototype.at) { var at = function (n) { n = Math.trunc(n) || 0; if (n < 0) n += this.length; return n < 0 || n >= this.length ? undefined : this[n]; }; [String, Array].forEach(function (T) { Object.defineProperty(T.prototype, 'at', { value: at, writable: true, configurable: true }); }); }
  if (window.Element && !Element.prototype.replaceChildren) Element.prototype.replaceChildren = function () { while (this.lastChild) this.removeChild(this.lastChild); this.append.apply(this, arguments); };
  if (!Object.hasOwn) Object.hasOwn = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  if (String.prototype.replaceAll && window.HTMLDialogElement) return;
  document.addEventListener('DOMContentLoaded', function () {
    var a = document.getElementById('app'); a.textContent = ''; a.style.cssText = 'padding:8vh 8vw;font:600 28px/1.5 sans-serif;color:#fff;text-align:center';
    ['Dieser Browser ist leider zu alt für QuizArena.', 'Am Fernseher hilft ein Fire TV Stick, ein Google TV oder ein Laptop am HDMI-Anschluss. Am Handy oder Computer hilft ein aktueller Browser.', 'Adresse: ' + location.host].forEach(function (t) { var p = document.createElement('p'); p.textContent = t; a.appendChild(p); });
  });
})();
