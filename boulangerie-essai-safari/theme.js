(() => {
  const root = document.documentElement;
  const key = 'b36-safari-essai-20261214:brigade36_noir_theme';
  const allowed = new Set(['auto', 'light', 'dark']);
  function apply(value) {
    if (value === 'light' || value === 'dark') root.dataset.theme = value;
    else delete root.dataset.theme;
  }
  try { apply(localStorage.getItem(key)); } catch {}
  document.addEventListener('change', ({target}) => {
    if (!target.matches?.('select[data-nm-theme]') || !allowed.has(target.value)) return;
    apply(target.value);
    try { localStorage.setItem(key, target.value); } catch {}
  });
})();
