/**
 * home.js: "Read more" buttons for long news items on the About page.
 *
 * Each item's text is clamped to three lines by CSS (.home__news--clamp in
 * assets/css/home.css). This script adds a "Read more" button only to items
 * whose text is actually cut off, and toggles the clamp when it is pressed.
 * Without JavaScript the items stay clamped and the "View all news" page
 * shows them in full.
 */
(function () {
  'use strict';

  function isCut(text) {
    return text.scrollHeight > text.clientHeight + 1;
  }

  function addButton(item, text) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'home__more';
    button.setAttribute('aria-expanded', 'false');
    button.textContent = 'Read more';
    button.addEventListener('click', function () {
      var open = item.classList.toggle('is-open');
      button.setAttribute('aria-expanded', String(open));
      button.textContent = open ? 'Show less' : 'Read more';
    });
    text.insertAdjacentElement('afterend', button);
  }

  /** Add buttons where text overflows; remove them where it no longer does. */
  function update() {
    var items = document.querySelectorAll('.home__news--clamp > li');
    Array.prototype.forEach.call(items, function (item) {
      var text = item.querySelector('.home__news-text');
      var button = item.querySelector('.home__more');
      if (!text || item.classList.contains('is-open')) return;
      if (isCut(text) && !button) addButton(item, text);
      else if (!isCut(text) && button) button.remove();
    });
  }

  var pending = null;
  function onResize() {
    if (pending) cancelAnimationFrame(pending);
    pending = requestAnimationFrame(update);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', update);
  else update();
  window.addEventListener('load', update);          // after web fonts change line breaks
  window.addEventListener('resize', onResize);
})();
