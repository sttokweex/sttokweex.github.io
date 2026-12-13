(() => {
  const toggle = document.querySelector('.theme-toggle');
  let saved;
  try { saved = localStorage.getItem('portfolio-theme'); } catch {}
  const setTheme = theme => {
    document.documentElement.dataset.theme = theme;
    toggle?.setAttribute('aria-label', theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
    toggle?.setAttribute('aria-pressed', String(theme === 'dark'));
  };
  setTheme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  toggle?.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(theme);
    try { localStorage.setItem('portfolio-theme', theme); } catch {}
  });
  const dialog = document.querySelector('.lightbox');
  let opener;
  dialog?.addEventListener('close', () => opener?.focus());
  document.querySelectorAll('.project img, .real-art img, .case-gallery img').forEach(img => {
    const parentLink = img.closest('a');
    const trigger = parentLink || img;
    if (!parentLink) { img.tabIndex = 0; img.setAttribute('role', 'button'); img.setAttribute('aria-label', 'Увеличить — ' + img.alt); }
    const show = event => {
      event.preventDefault();
      const large = dialog.querySelector('img');
      large.src = parentLink?.href || img.src;
      large.alt = img.alt;
      opener = trigger;
      dialog.showModal();
    };
    trigger.addEventListener('click', show);
    if (!parentLink) trigger.addEventListener('keydown', event => { if (['Enter', ' '].includes(event.key)) show(event); });
  });
  dialog?.querySelector('button').addEventListener('click', () => dialog.close());
  dialog?.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('revealed'); observer.unobserve(entry.target); }
    }), { threshold: .1 });
    document.querySelectorAll('.project').forEach(card => observer.observe(card));
  }
})();
