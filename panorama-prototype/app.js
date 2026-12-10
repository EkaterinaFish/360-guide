"use strict";

const API_KEY = "YOUR_YANDEX_MAPS_KEY";
const SEARCH_POINTS = [
  [56.83881, 60.60572], // Проспект Ленина у Дома Севастьянова
  [56.83694, 60.59747], // Площадь 1905 года
];
const stage = document.querySelector("#stage");
const demo = document.querySelector("#demo");
const context = demo.getContext("2d");
const mode = document.querySelector("#mode");
const cameraLabel = document.querySelector("#camera");
const degreesToRadians = Math.PI / 180;
const radiansToDegrees = 1 / degreesToRadians;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const wrap = angle => ((angle % 360) + 360) % 360;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
let demoDirection = [0, -6];
let demoFov = 76;
let player;
let camera;
let frame;

function directionVector(bearing, pitch) {
  const azimuth = bearing * degreesToRadians;
  const elevation = pitch * degreesToRadians;
  return [
    Math.sin(azimuth) * Math.cos(elevation),
    Math.sin(elevation),
    Math.cos(azimuth) * Math.cos(elevation),
  ];
}

function makeCamera(direction, span, width, height) {
  const [bearing, pitch] = direction;
  return {
    width, height, direction, span,
    forward: directionVector(bearing, pitch),
    right: directionVector(bearing + 90, 0),
    up: directionVector(bearing, pitch + 90),
    fx: width / (2 * Math.tan(clamp(span[0], 1, 175) * degreesToRadians / 2)),
    fy: height / (2 * Math.tan(clamp(span[1], 1, 175) * degreesToRadians / 2)),
  };
}

function toCamera(vector) {
  return [dot(vector, camera.right), dot(vector, camera.up), dot(vector, camera.forward)];
}

function toScreen([x, y, z]) {
  return [camera.width / 2 + camera.fx * x / z, camera.height / 2 - camera.fy * y / z];
}

function unproject(x, y) {
  const horizontal = (x - camera.width / 2) / camera.fx;
  const vertical = (camera.height / 2 - y) / camera.fy;
  const [east, up, north] = camera.forward.map((value, i) =>
    value + horizontal * camera.right[i] + vertical * camera.up[i]);
  return [
    wrap(Math.atan2(east, north) * radiansToDegrees),
    Math.atan2(up, Math.hypot(east, north)) * radiansToDegrees,
  ];
}

function drawDemo() {
  const { width, height, direction, fy } = camera;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(height * ratio);
  if (demo.width !== pixelWidth || demo.height !== pixelHeight) {
    demo.width = pixelWidth;
    demo.height = pixelHeight;
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#385564");
  sky.addColorStop(1, "#adc5bf");
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);
  const horizon = clamp(height / 2 + fy * Math.tan(direction[1] * degreesToRadians), 0, height);
  context.fillStyle = "#304e4d";
  context.fillRect(0, horizon, width, height - horizon);

  function line(from, to) {
    let a = toCamera(from);
    let b = toCamera(to);
    const near = 0.1;
    if (a[2] < near && b[2] < near) return;
    const clip = (start, end) => {
      const t = (near - start[2]) / (end[2] - start[2]);
      return start.map((value, i) => value + t * (end[i] - value));
    };
    if (a[2] < near) a = clip(a, b);
    if (b[2] < near) b = clip(b, a);
    context.moveTo(...toScreen(a));
    context.lineTo(...toScreen(b));
  }

  context.beginPath();
  for (let i = -36; i <= 36; i += 2) {
    line([i, -1.65, -36], [i, -1.65, 36]);
    line([-36, -1.65, i], [36, -1.65, i]);
  }
  context.strokeStyle = "#93c3ac55";
  context.stroke();
  for (const [bearing, label] of [[0, "С"], [90, "В"], [180, "Ю"], [270, "З"]]) {
    const point = toCamera(directionVector(bearing, 4));
    if (point[2] < 0.1) continue;
    const [x, y] = toScreen(point);
    context.font = "600 15px system-ui";
    context.textAlign = "center";
    context.fillStyle = "#203d45";
    context.fillText(label, x, y);
  }
}

const figureLayer = document.querySelector("#figures");
const list = document.querySelector("#coordinates");
const figures = Array.from({ length: 5 }, (_, i) => {
  const button = document.querySelector("#figure-template").content.firstElementChild.cloneNode(true);
  const label = document.createElement("li");
  const name = `Экскурсант ${i + 1}`;
  button.setAttribute("aria-label", name);
  button.title = name;
  const gradient = button.querySelector("linearGradient");
  gradient.id = `shade-${i}`;
  button.querySelector("g").setAttribute("fill", `url(#${gradient.id})`);
  figureLayer.append(button);
  list.append(label);
  const figure = { button, label, name, angles: [0, 0] };
  enableDrag(figure);
  return figure;
});

function enableDrag(figure) {
  const { button } = figure;
  let drag;
  button.addEventListener("pointerdown", event => {
    if (event.button !== 0 || drag) return;
    const [x, y] = toScreen(toCamera(directionVector(...figure.angles)));
    const rect = stage.getBoundingClientRect();
    drag = {
      id: event.pointerId,
      dx: x + rect.left - event.clientX,
      dy: y + rect.top - event.clientY,
    };
    button.setPointerCapture(event.pointerId);
  });
  button.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const rect = stage.getBoundingClientRect();
    const x = clamp(event.clientX - rect.left + drag.dx, 8, camera.width - 8);
    const y = clamp(event.clientY - rect.top + drag.dy, 8, camera.height - 8);
    figure.angles = unproject(x, y);
    scheduleRender();
  });
  button.addEventListener("lostpointercapture", event => {
    if (drag?.id === event.pointerId) drag = undefined;
  });
  button.addEventListener("keydown", event => {
    const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
    if (!delta) return;
    event.preventDefault();
    figure.angles = [
      wrap(figure.angles[0] + delta[0]),
      clamp(figure.angles[1] + delta[1], -89, 89),
    ];
    scheduleRender();
  });
}

function readCamera() {
  const { clientWidth: width, clientHeight: height } = stage;
  const verticalFov = 2 * Math.atan(Math.tan(demoFov * degreesToRadians / 2) * height / width) * radiansToDegrees;
  camera = makeCamera(
    player ? player.getDirection() : demoDirection,
    player ? player.getSpan() : [demoFov, verticalFov],
    width, height,
  );
}

function render() {
  frame = undefined;
  readCamera();
  if (!player) drawDemo();
  const { width, height, direction, span, fy } = camera;
  cameraLabel.textContent = `Азимут ${wrap(direction[0]).toFixed(1)}° · наклон ${direction[1].toFixed(1)}° · поле зрения ${span[0].toFixed(1)}°`;
  for (const { button, label, name, angles } of figures) {
    const [bearing, pitch] = angles;
    const point = toCamera(directionVector(bearing, pitch));
    const [x, y] = toScreen(point);
    button.hidden = point[2] <= 0.02 || x < -25 || x > width + 25 || y < -25 || y > height + 110;
    if (!button.hidden) {
      button.style.left = `${x}px`;
      button.style.top = `${y}px`;
      button.style.setProperty("--scale", clamp(fy / 380, 0.42, 2.8));
    }
    label.textContent = `${name} · ${bearing.toFixed(1)}°, ${pitch.toFixed(1)}°`;
  }
}

function scheduleRender() {
  frame ??= requestAnimationFrame(render);
}

function resetFigures() {
  readCamera();
  figures.forEach((figure, i) => {
    figure.angles = unproject(camera.width * (0.18 + i * 0.16), camera.height * (i % 2 ? 0.81 : 0.76));
  });
  scheduleRender();
}

function rotate(bearing, pitch) {
  const next = [wrap(bearing), clamp(pitch, -65, 65)];
  if (player) player.setDirection(next);
  else demoDirection = next;
  scheduleRender();
}

function zoom(factor) {
  readCamera();
  const [horizontal, vertical] = camera.span;
  if (player) {
    const scale = clamp(factor, Math.min(1, 12 / horizontal), Math.max(1, 125 / horizontal));
    player.setSpan([horizontal * scale, vertical * scale]);
  } else {
    demoFov = clamp(demoFov * factor, 24, 110);
  }
  scheduleRender();
}

let pan;
demo.addEventListener("pointerdown", event => {
  if (event.button !== 0 || pan) return;
  readCamera();
  pan = { id: event.pointerId, x: event.clientX, y: event.clientY, direction: [...demoDirection], span: [...camera.span] };
  demo.setPointerCapture(event.pointerId);
});
demo.addEventListener("pointermove", event => {
  if (pan?.id !== event.pointerId) return;
  rotate(
    pan.direction[0] - (event.clientX - pan.x) * pan.span[0] / camera.width,
    pan.direction[1] + (event.clientY - pan.y) * pan.span[1] / camera.height,
  );
});
demo.addEventListener("lostpointercapture", event => {
  if (pan?.id === event.pointerId) pan = undefined;
});
demo.addEventListener("wheel", event => {
  event.preventDefault();
  zoom(event.deltaY > 0 ? 1.12 : 1 / 1.12);
}, { passive: false });
document.querySelector("#left").onclick = () => {
  readCamera();
  rotate(camera.direction[0] - 15, camera.direction[1]);
};
document.querySelector("#right").onclick = () => {
  readCamera();
  rotate(camera.direction[0] + 15, camera.direction[1]);
};
document.querySelector("#out").onclick = () => zoom(1.2);
document.querySelector("#in").onclick = () => zoom(1 / 1.2);
document.querySelector("#reset").onclick = resetFigures;
new ResizeObserver(() => {
  player?.fitToViewport();
  scheduleRender();
}).observe(stage);

function fallback(reason) {
  const previous = player;
  player = undefined;
  previous?.destroy();
  stage.classList.remove("live");
  document.querySelector(".location").textContent = "Екатеринбург · Дом Севастьянова";
  mode.textContent = `Деморежим · ${reason}`;
  resetFigures();
}

async function openYandex() {
  if (!API_KEY || API_KEY === "YOUR_YANDEX_MAPS_KEY") {
    mode.textContent = "Деморежим · условная сцена, API-ключ не задан";
    return;
  }
  mode.textContent = "Деморежим · загружается панорама Яндекса";
  let timeout;
  try {
    const load = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `https://api-maps.yandex.ru/2.1/?apikey=${encodeURIComponent(API_KEY)}&lang=ru_RU`;
      script.onload = () => {
        if (window.ymaps) window.ymaps.ready(() => resolve(window.ymaps), reject);
        else reject(new Error("API Яндекса не загрузился"));
      };
      script.onerror = () => reject(new Error("API Яндекса не загрузился"));
      document.head.append(script);
    });
    const deadline = new Promise((_, reject) => {
      timeout = setTimeout(() => reject(new Error("истекло время ожидания Яндекса")), 12000);
    });
    const ymaps = await Promise.race([load, deadline]);
    if (!ymaps.panorama.isSupported()) throw new Error("браузер не поддерживает плеер Яндекса");
    const names = ["у Дома Севастьянова", "у площади 1905 года"];
    let scene;
    let sceneName;
    for (const [index, point] of SEARCH_POINTS.entries()) {
      const [found] = await Promise.race([Promise.resolve(ymaps.panorama.locate(point)), deadline]);
      if (!found) continue;
      scene = found;
      sceneName = names[index];
      break;
    }
    if (!scene) throw new Error("в обеих точках панорама не найдена");
    player = new ymaps.panorama.Player("player", scene, { controls: ["panoramaName"] });
    player.events.add("directionchange", scheduleRender);
    player.events.add("spanchange", scheduleRender);
    player.events.add("panoramachange", resetFigures);
    player.events.add("error", () => fallback("ошибка плеера Яндекса"));
    stage.classList.add("live");
    document.querySelector(".location").textContent = `Екатеринбург · панорама ${sceneName}`;
    mode.textContent = "Панорама Яндекса · приближённая привязка фигурок";
    resetFigures();
  } catch (error) {
    fallback(error instanceof Error ? error.message : "панорама Яндекса недоступна");
  } finally {
    clearTimeout(timeout);
  }
}

resetFigures();
openYandex();
