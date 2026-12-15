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

// Fictional client-side walkthrough: real systems enforce idempotency on the server.
(() => {
  const root = document.querySelector('[data-idempotency-demo]');
  if (!root) return;
  const balanceEl = root.querySelector('[data-balance]');
  const statusEl = root.querySelector('[data-demo-status]');
  const journal = root.querySelector('[data-demo-journal]');
  const addButton = root.querySelector('[data-demo-add]');
  const repeatButton = root.querySelector('[data-demo-repeat]');
  const delayButton = root.querySelector('[data-demo-delay]');
  let balance = 500, serverBalance = 500, sequence = 0, activeId = null, phase = 'idle', timer = null, applied = new Map();
  const render = () => {
    balanceEl.textContent = balance.toLocaleString('ru-RU') + ' демо-ед.';
    addButton.disabled = phase === 'pending' || phase === 'unknown';
    delayButton.disabled = phase === 'pending' || phase === 'unknown';
    repeatButton.disabled = !activeId || phase === 'pending';
    root.dataset.state = phase;
  };
  const log = message => {
    const li = document.createElement('li');
    const time = document.createElement('time'); time.textContent = new Date().toLocaleTimeString('ru-RU');
    li.append(time, document.createTextNode(message)); journal.prepend(li);
  };
  const settle = (id, loseResponse = false) => {
    const duplicate = applied.has(id);
    if (!duplicate) {
      serverBalance += 100;
      applied.set(id, serverBalance);
    }
    phase = loseResponse ? 'unknown' : 'success';
    if (loseResponse) {
      statusEl.textContent = 'Ответ задержан. Результат неизвестен; баланс на экране пока не изменён.';
      log('Ответ не получен вовремя. Интерфейс не меняет баланс; повторите событие с тем же ключом.');
    } else {
      balance = applied.get(id);
      statusEl.textContent = duplicate ? 'Результат подтверждён повтором. Баланс обновлён; повторного начисления нет.' : 'Операция подтверждена. Баланс обновлён.';
      log(duplicate ? 'Повтор ' + id + ': сервер вернул сохранённый результат, начисление не повторено.' : 'Операция ' + id + ' подтверждена сервером: начислено 100 демо-ед.');
    }
    render();
  };
  const start = (loseResponse, newOperation = true) => {
    if (phase === 'pending') return;
    if (newOperation || !activeId) activeId = 'demo-' + (++sequence);
    const id = activeId;
    phase = 'pending'; statusEl.textContent = 'Обрабатываем операцию…'; log('Отправлено событие ' + id + '.'); render();
    clearTimeout(timer);
    timer = setTimeout(() => settle(id, loseResponse), loseResponse ? 1200 : 650);
  };
  addButton.addEventListener('click', () => start(false));
  delayButton.addEventListener('click', () => start(true));
  repeatButton.addEventListener('click', () => start(false, false));
  root.querySelector('[data-demo-reset]').addEventListener('click', () => {
    clearTimeout(timer); timer = null; balance = 500; serverBalance = 500; sequence = 0; activeId = null; phase = 'idle'; applied = new Map(); journal.replaceChildren(); statusEl.textContent = 'Демо сброшено. Можно начать заново.'; render();
  });
  render();
})();
