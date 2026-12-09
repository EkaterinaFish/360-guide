'use strict';
const panel = document.getElementById('panel');
const title = document.getElementById('panel-title');
const text = document.getElementById('panel-text');
const panels = {
  start: {title: 'Попробовать тренажёр', text: 'Пока доступен демонстрационный маршрут.'},
  training: {title: 'Тренировка', text: 'Режим пока не разработан.'},
  history: {title: 'История объекта', text: 'Материалы будут добавлены позже.'},
  photos: {title: 'Архивные фотографии', text: 'Материалы будут добавлены позже.'},
  architecture: {title: 'Архитектурные особенности', text: 'Материалы будут добавлены позже.'},
  continue: {title: 'Продолжить', text: 'Следующий этап пока не разработан.'}
};
for (const button of document.querySelectorAll('[data-panel]')) {
  button.addEventListener('click', () => {
    const content = panels[button.dataset.panel];
    title.textContent = content.title;
    text.textContent = content.text;
    panel.showModal();
  });
}

// Переключение разделов без перезагрузки документа.
const views = document.querySelectorAll('[data-view]');
const links = document.querySelectorAll('.nav a[href^="#"]');
function showView() {
  const requested = location.hash.slice(1);
  const active = ['home', 'about', 'demo', 'intro'].includes(requested) ? requested : 'home';
  document.body.classList.toggle('intro-active', active === 'intro');
  if (active !== 'intro' && document.fullscreenElement === document.getElementById('panorama-shell')) document.exitFullscreen().catch(console.error);
  for (const view of views) view.hidden = view.id !== active;
  for (const link of links) {
    const selected = link.hash === '#' + active;
    link.classList.toggle('nav-current', selected);
    if (selected) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.title = ({home:'Екатеринбург',about:'О тренажёре',demo:'Демо-маршрут',intro:'Режим ознакомления'})[active] + ' — 360° ГИД';
  window.scrollTo(0, 0);
}
for (const link of document.querySelectorAll('a[href^="#"]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    showView();
  });
}
window.addEventListener('popstate', showView);
window.addEventListener('hashchange', showView);
showView();

const shell = document.getElementById('panorama-shell');
const fullscreenToggle = document.getElementById('fullscreen-toggle');
fullscreenToggle.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement === shell) await document.exitFullscreen();
    else if (shell.requestFullscreen) await shell.requestFullscreen();
    else throw new Error('Полноэкранный режим не поддерживается браузером.');
  } catch (error) {
    title.textContent = 'Полноэкранный режим';
    text.textContent = 'Не удалось переключить полноэкранный режим.';
    panel.showModal();
    console.error(error);
  }
});
document.addEventListener('fullscreenchange', () => {
  const expanded = document.fullscreenElement === shell;
  fullscreenToggle.setAttribute('aria-pressed', String(expanded));
  fullscreenToggle.setAttribute('aria-label', expanded ? 'Свернуть панораму' : 'Развернуть панораму');
  fullscreenToggle.querySelector('img').hidden = expanded;
  fullscreenToggle.querySelector('svg').hidden = !expanded;
  fullscreenToggle.querySelector('.fullscreen-label').hidden = !expanded;
});
