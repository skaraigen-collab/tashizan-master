(function loadScriptShim() {
  const el = document.createElement('script');
  el.src = 'script.js';
  el.defer = false;
  el.async = false;
  document.head.appendChild(el);
})();
