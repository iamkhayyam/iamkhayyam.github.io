/* Share control: copy the link, open the phone's share sheet. No libraries, no tracking, no cookies.
   The plain links in the markup work without this file; this only adds the two buttons.
   Each .share box carries its own address and title (data-share-url, data-share-title), so the
   same code works under a post, in a list, and in a post that the list opens in place. */
(function () {
  var root = document.documentElement;
  root.classList.add('share-js');
  if (navigator.share) root.classList.add('share-can');

  function box(el) { return el.closest('.share'); }
  function say(el, text) {
    var s = box(el).querySelector('.share-status');
    if (!s) return;
    s.textContent = text;
    clearTimeout(s._t);
    s._t = setTimeout(function () { s.textContent = ''; }, 2600);
  }
  function legacyCopy(text) {
    var t = document.createElement('textarea');
    t.value = text; t.setAttribute('readonly', '');
    t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(t); t.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(t);
    return ok;
  }

  document.addEventListener('click', function (e) {
    var copy = e.target.closest('[data-share-copy]');
    var native = e.target.closest('[data-share-native]');
    if (copy) {
      var url = box(copy).getAttribute('data-share-url');
      var done = function () { say(copy, 'Link copied'); };
      var fail = function () { say(copy, legacyCopy(url) ? 'Link copied' : 'Could not copy. The address is in the links below.'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(done, fail);
      else fail();
    } else if (native && navigator.share) {
      var b = box(native);
      navigator.share({ title: b.getAttribute('data-share-title'), url: b.getAttribute('data-share-url') })
        .catch(function () {}); // closing the sheet is not an error
    }
  });

  // Escape closes an open list menu and puts focus back on its button.
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = document.querySelector('details.share[open]');
    if (open) { open.removeAttribute('open'); open.querySelector('summary').focus(); }
  });
})();
