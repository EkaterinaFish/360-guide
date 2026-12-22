'use strict';
const panel = document.getElementById('panel');
const title = document.getElementById('panel-title');
const text = document.getElementById('panel-text');
const sourceLink = document.getElementById('panel-source');
for (const button of document.querySelectorAll('[data-panel]')) {
  button.addEventListener('click', () => {
    if (currentRouteStop === 0) {
      location.href = 'square1905.html#' + button.dataset.panel;
      return;
    }
    const content = routeMaterials[currentRouteStop][button.dataset.panel];
    title.textContent = content.title;
    text.textContent = content.text;
    sourceLink.hidden = !content.source;
    if (content.source) sourceLink.href = content.source;
    panel.showModal();
  });
}

// Пример прохождения из макета. На карте отмечены ориентиры маршрутов.
const routes = [
  {name: 'Исторический центр', photo: 'centre', total: 5, done: 2, point: '60.6057,56.8389', href: '#historic'},
  {name: 'Уралмаш', photo: 'uralmash', total: 3, done: 3, point: '60.5720,56.9016'},
  {name: 'Екатеринбург научный', photo: 'science', total: 3, done: 0, point: '60.6535,56.8435'},
  {name: 'Литературный Екатеринбург', photo: 'literature', total: 4, done: 0, point: '60.6067,56.8443'},
  {name: 'Город XXI века', photo: 'city21', total: 3, done: 0, point: '60.5892,56.8440'}
];

function routeAction(route, label) {
  const button = document.createElement(route.href ? 'a' : 'button');
  button.textContent = label;
  button.setAttribute('aria-label', label === route.name ? label : label + ' — ' + route.name);
  if (route.href) {
    button.href = route.href;
  } else {
    button.type = 'button';
    button.addEventListener('click', () => {
      title.textContent = route.name;
      text.textContent = 'Маршрут в разработке. Сейчас доступен «Исторический центр».';
      sourceLink.hidden = true;
      panel.showModal();
    });
  }
  return button;
}

const catalogue = document.getElementById('routes');
const mapView = document.getElementById('routes-map');
for (const route of routes) {
  const finished = route.done === route.total;
  const card = document.createElement('article');
  card.className = 'route-card ' + route.photo;
  card.innerHTML = `
    <img class="route-photo" src="assets/route-${route.photo}.jpg" alt="">
    <h2>${route.name}</h2>
    <div class="stops" aria-hidden="true"></div>
    <p>${route.done} из ${route.total} остановок</p>`;
  const stops = card.querySelector('.stops');
  const completedSegments = Math.max(0, route.done - 1);
  stops.style.setProperty('--progress', (100 * completedSegments / (route.total - 1)) + '%');
  for (let i = 1; i <= route.total; i++) {
    const stop = document.createElement('span');
    if (i <= route.done) stop.className = 'visited';
    if (finished && i === route.total) stop.textContent = '✓';
    stops.append(stop);
  }
  const action = routeAction(route, finished ? 'Повторить' : route.done ? 'Продолжить' : 'Начать');
  action.className = 'route-action';
  card.append(action);
  catalogue.append(card);
  const item = document.createElement('li');
  item.append(routeAction(route, route.name));
  mapView.querySelector('ol').append(item);
}

const viewButtons = document.querySelectorAll('.catalog-switch button');
for (const button of viewButtons) {
  button.addEventListener('click', () => {
    const showMap = button.getAttribute('aria-controls') === mapView.id;
    catalogue.hidden = showMap;
    mapView.hidden = !showMap;
    for (const option of viewButtons) option.setAttribute('aria-pressed', String(option === button));
    const map = mapView.querySelector('iframe');
    if (showMap && !map.hasAttribute('src')) {
      const points = routes.map((route, i) => route.point + ',pm2blm' + (i + 1));
      map.src = 'https://yandex.ru/map-widget/v1/?ll=60.611,56.871&z=12&pt=' + points.join('~');
    }
  });
}

// Переключение разделов без перезагрузки документа.
const views = document.querySelectorAll('[data-view]');
const links = document.querySelectorAll('.nav a[href^="#"]');
function showView() {
  const requested = location.hash.slice(1);
  if (requested !== 'intro' && document.body.classList.contains('intro-active')) {
    document.getElementById('mentor-stop').click();
  }
  const active = ['home', 'about', 'demo', 'historic', 'intro'].includes(requested) ? requested : 'home';
  document.body.classList.toggle('intro-active', active === 'intro');
  if (active !== 'intro' && document.fullscreenElement === document.getElementById('panorama-shell')) document.exitFullscreen().catch(console.error);
  for (const view of views) view.hidden = view.id !== active;
  for (const link of links) {
    const section = active === 'historic' ? 'demo' : active;
    const selected = link.hash === '#' + section && !link.classList.contains('nav-try');
    link.classList.toggle('nav-current', selected);
    if (selected) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.title = ({home:'Екатеринбург',about:'О тренажёре',demo:'Маршруты',historic:'Исторический центр',intro:'Режим ознакомления'})[active] + ' — 360° ГИД';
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

const routeStops = [
  {title:'Площадь 1905 года', point:[56.83789,60.59722], image:'../assets/historic-stop-1.png', note:'Посмотрите на башню с часами. Как выглядела площадь, когда этих часов ещё не было? Давайте проследим, как торговые ряды превратились в здание городской администрации.'},
  {title:'Плотинка', point:[56.838074,60.603497], image:'../assets/historic-stop-2.png', note:'На Плотинке обратите внимание на связь истории города с рекой Исеть и старой заводской плотиной.'},
  {title:'Дом Севастьянова', point:[56.838961,60.605783], image:'../assets/historic-stop-3.png', note:'Осмотрите Дом Севастьянова на панораме и опишите его внешний облик и заметные архитектурные детали.'},
  {title:'Памятник Татищеву и де Геннину', point:[56.83819,60.60585], image:'../assets/historic-stop-4.png', note:'У памятника основателям Екатеринбурга расскажите, почему их имена связаны с историей города.'},
  {title:'Водонапорная башня', point:[56.837955,60.605453], image:'../assets/historic-stop-5.png', note:'Завершите маршрут у водонапорной башни. Обратите внимание на её промышленное прошлое и современное место в городском пространстве.'}
];
const routeMaterials = [
  {
    narration: 'Мы начинаем прогулку по историческому центру Екатеринбурга. Перед нами площадь тысяча девятьсот пятого года. Найдите здание администрации и поднимите взгляд от окон к башне с часами. А теперь представьте эту крышу без башни. Именно таким здание увидели бы горожане в начале пятидесятых годов. Куранты появились здесь в тысяча девятьсот пятьдесят четвёртом году. А ещё раньше на этом месте торговали. В лавках Гостиного двора покупали товары, позднее в его залах работал музей. Здание надстроили, и со временем оно стало домом городского Совета. У самой площади тоже сохранилась память о прошлом. Когда здесь стоял Богоявленский собор, площадь называли Кафедральной. В тысяча девятьсот пятом году на ней проходили митинги. В октябре во время нападения на участников одного из них погибли люди. Четырнадцать лет спустя площадь получила своё нынешнее название. Дальше мы пройдём к Плотинке и увидим, с чего начинался город-завод.',
    history:{text:'В 1905 году на Кафедральной площади проходили митинги. 19 октября при нападении на участников митинга погибли люди. В память о событиях 1905 года площадь переименовали в 1919 году.'},
    photos:{text:'В портфеле есть снимки рынка до 1917 года и строительства Горсовета в 1930–1931 годах. Сравните их с видами площади 1948 и 1950 годов. Башня с часами появилась позже, в 1954 году.'},
    architecture:{text:'У здания администрации повторяются высокие колонны, а над карнизом стоят скульптуры. Башня со шпилем выделяет центр главного фасада. Рассмотрите детали крупным планом в разделе «Архитектурные особенности».'},
    answers: [
      [/час[ыао]|курант|башн|шпил|звезд/, 'Башню со шпилем надстроили в 1954 году. Куранты установили 3 ноября. Диаметр циферблата составляет 3,5 метра.'],
      [/гостин|торг|администрац|горсовет|рынок/, 'Здесь находился Новый Гостиный двор с торговыми лавками. После революции в нём работали отделы областного музея. В 1930 году здание начали надстраивать до пяти этажей.'],
      [/собор|храм|как.*раньше.*называл|как.*называл.*раньше/, 'Кафедральная площадь получила имя по Богоявленскому собору. Его снесли в 1930 году, через 11 лет после переименования площади.'],
      [/канцеляр|консерватор/, 'В XVIII веке здесь находилась Горная канцелярия. В 1830-х годах здание перестроили по проекту Михаила Малахова, а в 1934 году сюда въехала консерватория.'],
      [/назва|наз[ыа]в|переимен|митинг|октябр|революц|1905|1919|истори/, null]
    ]
  },
  {
    history:{title:'Плотинка',text:'Исторический сквер и Плотинка — место, с которого начинался Екатеринбург. Здесь располагался завод, давший начало городу.',source:'https://m-i-e.ru/progulki23'},
    photos:{title:'Что рассмотреть на Плотинке',text:'На фото видны вода, прогулочная территория и линии старой плотины. Предложите группе сравнить промышленную функцию места с его нынешним обликом.'},
    architecture:{title:'Заводская плотина',text:'Расскажите о связи плотины с историей Екатеринбургского завода. Покажите, как гидротехническое сооружение стало частью городского ландшафта.'}
  },
  {
    history:{title:'Дом Севастьянова',text:'Каменный дом в историческом центре известен угловой ротондой и бельведером. Его история начинается в начале XIX века.',source:'https://xn--80aacihbsaadt3bf2agdeshz.xn--p1ai/page389988.html'},
    photos:{title:'Что рассмотреть на панораме',text:'Найдите ротонду, верхний бельведер и различия в оформлении фасадов. Поверните панораму, чтобы осмотреть здание с разных сторон.'},
    architecture:{title:'Архитектурные особенности',text:'У здания выразительный угловой объём с ротондой и бельведером. При объяснении предложите группе сравнить декоративные элементы разных частей фасада.',source:'https://xn--80aacihbsaadt3bf2agdeshz.xn--p1ai/page389988.html'}
  },
  {
    history:{title:'Памятник Татищеву и де Геннину',text:'Памятник посвящён основателям Екатеринбурга. Его открыли в 1998 году, к 275-летию города.',source:'https://eng.m-i-e.ru/tproduct/1438246511-845461991771-monument-to-vasily-tatishchev-and-wilhel'},
    photos:{title:'Что рассмотреть у памятника',text:'На постаменте изображены две фигуры. Предложите экскурсантам рассмотреть их одежду и определить, кто из основателей изображён в треуголке.'},
    architecture:{title:'Композиция памятника',text:'Две бронзовые фигуры обращены к Историческому скверу. В их руках — план города. Этот ракурс связывает монумент с местом, где начинался Екатеринбург.',source:'https://eng.m-i-e.ru/tproduct/1438246511-845461991771-monument-to-vasily-tatishchev-and-wilhel'}
  },
  {
    history:{title:'Водонапорная башня',text:'Башня на Плотинке стала филиалом Музея истории Екатеринбурга в 1995 году. В 1940–1960-х годах её переоборудовали под жилые квартиры.',source:'https://m-i-e.ru/project-tower'},
    photos:{title:'Что рассмотреть у башни',text:'Сравните кирпичный нижний ярус и деревянную верхнюю часть. Обратите внимание, как башня выделяется на фоне окружающей застройки.'},
    architecture:{title:'Башня и её новое назначение',text:'Сегодня внутри находится музей, посвящённый истории Плотинки и самой башни. Экспозиция рассказывает и о промышленной территории, и о семьях, живших здесь.',source:'https://m-i-e.ru/project-tower'}
  }
];
let currentRouteStop = 0;
const stopTitle = document.getElementById('intro-stop-title');
const stopMessage = document.getElementById('intro-message');
const stopCount = document.getElementById('intro-count');
const stopProgress = document.getElementById('intro-progress');
const panoramaShell = document.getElementById('panorama-shell');
const panoramaFrame = panoramaShell.querySelector('iframe');
const previousStop = document.getElementById('intro-prev');
const nextStop = document.getElementById('intro-continue');
function showStopView() {
  const stop = routeStops[currentRouteStop];
  const isSquare = currentRouteStop === 0;
  panoramaShell.querySelector('.pano-hint').hidden = isSquare;
  panoramaFrame.title = 'Яндекс Панорама — ' + stop.title;
  const url = new URL('panorama/index.html', document.baseURI);
  if (isSquare) url.searchParams.set('scene', 'square1905');
  url.searchParams.set('lat', stop.point[0]);
  url.searchParams.set('lon', stop.point[1]);
  url.searchParams.set('title', stop.title);
  url.searchParams.set('photo', stop.image);
  if (panoramaFrame.src !== url.href) panoramaFrame.src = url.href;
}
function renderRouteStop() {
  const stop = routeStops[currentRouteStop];
  stopTitle.textContent = stop.title;
  stopMessage.textContent = stop.note;
  stopCount.textContent = (currentRouteStop + 1) + ' из ' + routeStops.length;
  stopProgress.value = currentRouteStop + 1;
  previousStop.disabled = currentRouteStop === 0;
  nextStop.textContent = currentRouteStop === routeStops.length - 1 ? 'Завершить маршрут →' : 'Следующая точка →';
  showStopView();
  resetMentor();
}
previousStop.addEventListener('click', () => {
  if (currentRouteStop > 0) {
    currentRouteStop -= 1;
    renderRouteStop();
  }
});
nextStop.addEventListener('click', () => {
  if (currentRouteStop < routeStops.length - 1) {
    currentRouteStop += 1;
    renderRouteStop();
  } else {
    location.hash = '#historic';
  }
});
document.querySelector('.historic-start[href="#intro"]').addEventListener('click', () => {
  currentRouteStop = 0;
  renderRouteStop();
});
const mentorPlay = document.getElementById('mentor-play');
const mentorStop = document.getElementById('mentor-stop');
const mentorChatForm = document.getElementById('mentor-chat-form');
const mentorQuestion = document.getElementById('mentor-question');
const mentorChatLog = document.getElementById('mentor-chat-log');
function getNarration() {
  const materials = routeMaterials[currentRouteStop];
  if (materials.narration) return materials.narration;
  return routeStops[currentRouteStop].title + '. ' + materials.history.text + ' ' + materials.architecture.text;
}
mentorPlay.addEventListener('click', () => {
  if (!('speechSynthesis' in window)) {
    mentorChatLog.querySelector('.mentor-note')?.remove();
    const note = document.createElement('p');
    note.className = 'mentor-note';
    note.textContent = 'Озвучивание не поддерживается этим браузером. Текст рассказа: ' + getNarration();
    mentorChatLog.append(note);
    return;
  }
  window.speechSynthesis.cancel();
  const narration = new SpeechSynthesisUtterance(getNarration());
  narration.lang = 'ru-RU';
  narration.rate = 0.96;
  narration.onstart = () => { mentorPlay.disabled = true; mentorStop.disabled = false; };
  narration.onend = narration.onerror = () => { mentorPlay.disabled = false; mentorStop.disabled = true; };
  mentorPlay.disabled = true;
  mentorStop.disabled = false;
  window.speechSynthesis.speak(narration);
});
mentorStop.addEventListener('click', () => {
  window.speechSynthesis?.cancel();
  mentorPlay.disabled = false;
  mentorStop.disabled = true;
});
mentorChatForm.addEventListener('submit', event => {
  event.preventDefault();
  const question = mentorQuestion.value.trim();
  if (!question) return;
  const terms = question.toLocaleLowerCase('ru-RU').replaceAll('ё', 'е');
  const materials = routeMaterials[currentRouteStop];
  let answer;
  const match = materials.answers?.find(([pattern]) => pattern.test(terms));
  if (match) answer = match[1] ?? materials.history.text;
  else if (/фото|раньше|стар|архив|сравн/.test(terms)) answer = materials.photos.text;
  else if (/архит|колон|фасад|ротонд|бельвед|стиль|элемент|детал|выгляд|скульптур|карниз|капител/.test(terms)) answer = materials.architecture.text;
  else answer = materials.answers ? 'В материалах этой остановки нет готового ответа. Можно спросить о названии площади, соборе, Гостином дворе или курантах.' : materials.history.text;
  mentorChatLog.querySelector('.mentor-note')?.remove();
  const asked = document.createElement('p');
  asked.className = 'mentor-question';
  asked.textContent = question;
  const replied = document.createElement('p');
  replied.className = 'mentor-answer';
  replied.textContent = answer;
  mentorChatLog.append(asked, replied);
  mentorChatLog.scrollTop = mentorChatLog.scrollHeight;
  mentorQuestion.value = '';
  mentorQuestion.focus();
});
function resetMentor() {
  if (!mentorStop.disabled) mentorStop.click();
  mentorQuestion.value = '';
  mentorChatLog.replaceChildren();
  const note = document.createElement('p');
  note.className = 'mentor-note';
  note.textContent = currentRouteStop === 0 ? 'Спросите по материалам портфеля, например «Когда появились куранты?»' : 'Спросите об истории, фотографиях или архитектуре этой остановки.';
  mentorChatLog.append(note);
}
renderRouteStop();
window.addEventListener('pagehide', () => { if (!mentorStop.disabled) mentorStop.click(); });

const shell = document.getElementById('panorama-shell');
const fullscreenToggle = document.getElementById('fullscreen-toggle');
fullscreenToggle.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement === shell) await document.exitFullscreen();
    else if (shell.requestFullscreen) await shell.requestFullscreen();
    else throw new Error('Полноэкранный режим не поддерживается браузером.');
  } catch (error) {
    title.textContent = 'Полноэкранный режим';
    sourceLink.hidden = true;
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


function startRouteQuiz(mode) {
  const quiz = document.querySelector('#quiz');
  const message = quiz.querySelector('p');
  const answers = quiz.querySelector('.answers');
  const stops = Array.from(document.querySelectorAll('.historic-stops li'), li =>
    Array.from(li.childNodes).filter(node => node.nodeType === 3)
      .map(node => node.textContent.trim()).filter(Boolean).join(' '));
  const training = mode === 'Тренировка';
  const chosen = [];
  quiz.querySelector('h2').textContent = mode;
  function option(label, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = action;
    answers.append(button);
  }
  function render(feedback = '') {
    answers.replaceChildren();
    const step = chosen.length;
    if (step === stops.length) {
      const score = chosen.filter((n, i) => n === i).length;
      message.textContent = training ? 'Верно! Вы собрали весь маршрут.' :
        'На своих местах — ' + score + ' из ' + stops.length + '.';
      if (score < stops.length) {
        const list = document.createElement('ol');
        list.setAttribute('aria-label', 'Правильный порядок');
        list.style.paddingLeft = '24px';
        message.textContent += ' Правильный порядок остановок';
        stops.forEach(name => {
          const item = document.createElement('li');
          item.textContent = name;
          list.append(item);
        });
        answers.append(list);
      }
      option('Повторить', () => startRouteQuiz(mode));
      option('К маршруту', () => quiz.close());
    } else {
      message.textContent = feedback + 'Выберите остановку № ' + (step + 1) + ' из ' + stops.length + '.';
      stops.map((_, i) => i).filter(i => !chosen.includes(i))
        .sort((a,b) => stops[a].localeCompare(stops[b], 'ru'))
        .forEach(i => option(stops[i], () => {
          if (training && i !== step) {
            message.textContent = 'Попробуйте ещё раз. Остановка № ' + (step + 1) + ' начинается на «' + stops[step][0] + '».';
            return;
          }
          chosen.push(i);
          render(training ? 'Верно! ' : '');
        }));
    }
    answers.querySelector('button').focus();
  }
  if (!quiz.open) quiz.showModal();
  render();
}
document.querySelectorAll('[data-quiz]').forEach(button => {
  button.onclick = () => startRouteQuiz(button.dataset.quiz);
});


