'use strict';

const stopId = new URLSearchParams(location.search).get('stop');
const stop = historicLessons.find(item => item.id === stopId);

if (stop) {
  const number = historicLessons.indexOf(stop) + 2;
  const back = 'index.html#intro/' + stop.id;
  const image = new URL(stop.image, new URL('panorama/', document.baseURI)).href;
  document.querySelector('.lesson-head a').href = back;
  document.querySelector('.lesson-head span').textContent = 'Исторический центр · ' + number + ' из 5';
  document.querySelector('h1').textContent = stop.title;

  // В шаблон попадают только данные из справочника остановок.
  document.getElementById('materials').innerHTML = `
    <article data-section="history">
      <h2>${stop.headline}</h2>
      <p class="lead">${stop.history.text}</p>
      <div class="details">
        <section>
          <img src="${image}" alt="${stop.title}" style="max-width:268px;margin:auto">
          <div><h3>${stop.chapters[0][0]}</h3><p>${stop.chapters[0][1]}</p></div>
        </section>
      </div>
      ${stop.chapters.slice(1).map(([title, body]) => `<h3>${title}</h3><p>${body}</p>`).join('')}
      <aside><strong>Как показать это группе</strong>${stop.tip}</aside>
      <h3>Источники</h3>
      <ul class="refs">${stop.sources.map(([label, url]) => `<li><a href="${url}" target="_blank" rel="noopener">${label} ↗</a></li>`).join('')}</ul>
      <a class="next" href="#photos">Посмотреть архивные фотографии →</a>
    </article>
    <article data-section="photos" hidden>
      <h2>Как менялось это место</h2>
      <p class="lead">${stop.photos.text}</p>
      <ol class="timeline">
        ${stop.timeline.map(([date, title, caption, author, src, link]) => `
          <li>
            <a class="photo" href="${link}" target="_blank" rel="noopener">
              <img src="${src}" loading="lazy" alt="${title}" referrerpolicy="no-referrer">
              <span>Открыть в коллекции ↗</span>
            </a>
            <div><b>${date}</b><h3>${title}</h3><p>${caption}</p><small>${author}</small></div>
          </li>`).join('')}
        <li>
          <img src="${image}" alt="${stop.title}" style="max-width:268px;margin:auto">
          <div><b>Современный вид</b><h3>${stop.title}</h3><p>${stop.compare}</p><small>Фотография маршрута «Исторический центр»</small></div>
        </li>
      </ol>
      <a class="next" href="#architecture">Рассмотреть архитектурные детали →</a>
    </article>
    <article data-section="architecture" hidden>
      <h2>${stop.detailTitle}</h2>
      <p class="lead">${stop.architecture.text}</p>
      <div class="details">
        ${stop.details.map(([title, body, crop]) => `
          <section>
            <svg viewBox="${crop.join(' ')}" role="img" aria-label="${title}" style="max-width:${Math.min(300,crop[2]*2)}px;margin:auto">
              <image href="${image}" width="268" height="282"/>
            </svg>
            <div><h3>${title}</h3><p>${body}</p></div>
          </section>`).join('')}
      </div>
      <aside><strong>На панораме</strong>${stop.note} Нажмите на метку, чтобы прочитать пояснение. Кнопка «Вернуть ракурс» снова покажет объект целиком.</aside>
      <a class="next" href="${back}">Вернуться к остановке →</a>
    </article>`;

  for (const img of document.querySelectorAll('.timeline .photo img')) {
    img.addEventListener('error', () => {
      img.hidden = true;
      img.nextElementSibling.textContent = 'Снимок не загрузился. Открыть в коллекции ↗';
    });
  }

  function selectMaterial() {
    const current = ['photos', 'architecture'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'history';
    for (const article of document.querySelectorAll('article')) article.hidden = article.dataset.section !== current;
    for (const link of document.querySelectorAll('nav a')) {
      if (link.hash === '#' + current) {
        link.setAttribute('aria-current', 'page');
        document.title = link.textContent + ' — ' + stop.title;
      } else link.removeAttribute('aria-current');
    }
    window.scrollTo(0, 0);
  }
  for (const link of document.querySelectorAll('a[href^="#"]')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button) return;
      event.preventDefault();
      if (link.hash !== location.hash) history.pushState(null, '', link.hash);
      selectMaterial();
      document.querySelector('nav [aria-current]').focus({preventScroll:true});
    });
  }
  window.addEventListener('popstate', selectMaterial);
  window.addEventListener('hashchange', selectMaterial);
  selectMaterial();
} else {
  location.replace('index.html#historic');
}
