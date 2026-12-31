/**
 * teaching.js: builds the "Download teaching philosophy" file from the page.
 *
 * The download text is taken from the paragraphs inside #philosophy when the
 * page loads, so editing the philosophy in _pages/teaching.md updates the
 * download automatically; there is no second copy of the text to maintain.
 *
 * Markup expected in _pages/teaching.md:
 *   <div id="philosophy"> <p>…</p> <p>…</p> </div>
 *   <a id="philosophy-download" download="…txt" href="#" hidden>…</a>
 * The link starts hidden and is shown only once the file is ready.
 */
(function () {
  'use strict';

  function build() {
    var box = document.getElementById('philosophy');
    var link = document.getElementById('philosophy-download');
    if (!box || !link) return;

    var paragraphs = Array.prototype.map.call(box.querySelectorAll('p'), function (p) {
      return p.textContent.replace(/\s+/g, ' ').trim();
    }).filter(Boolean);

    var text = ['Andrews Boahen', 'Teaching philosophy', ''].concat(paragraphs.join('\n\n')).join('\n');
    link.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(text);
    link.hidden = false;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
