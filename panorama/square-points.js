"use strict";

// Координаты деталей на исходном виде после lookAt, от левого верхнего угла.
// Отступы dx, dy уводят кнопку в сторону, чтобы она не закрывала саму деталь.
const squareFrame = {
    width: 1363, height: 964,
    points: [
        {
            x: 657, y: 145, dx: 54, dy: -12, title: "Шпиль и звезда",
            text: "Шпиль продолжает линию башни над крышей. На его вершине — пятиконечная звезда. На металлический каркас установили три слоя стекла, а внутри поместили лампу."
        },
        {
            x: 652, y: 303, dx: -74, dy: -12, title: "Городские куранты",
            text: "Куранты установили 3 ноября 1954 года. Диаметр циферблата — 3,5 метра. Для него выбирали матовую поверхность, чтобы солнечные блики не мешали различать стрелки с площади."
        },
        {
            x: 560, y: 449, dx: -56, dy: 28, title: "Колонны и капители",
            text: "Над главным входом видны четыре светлые колонны. Вверху каждая расширяется и заканчивается рельефным украшением. Эта верхняя часть колонны называется капителью."
        },
        {
            x: 735, y: 345, dx: 55, dy: -26, title: "Карниз и скульптуры",
            text: "Посмотрите на фигуры по сторонам башни. Под ними проходит выступающий горизонтальный пояс — карниз. Он подчёркивает границу между фасадом и крышей."
        },
        {
            x: 646, y: 617, dx: 64, dy: 18, title: "От лавок до Горсовета", history: true,
            text: "На месте здания администрации находился Новый Гостиный двор. После революции в нём работали отделы областного музея. В 1930 году здание начали надстраивать до пяти этажей."
        }
    ]
};

const radians = Math.PI / 180;

// Переход от координат на снимке к направлению луча с учётом наклона камеры.
function pointRay(point, reference, sceneFrame) {
    const [bearing, pitch] = reference.direction.map(angle => angle * radians);
    const [halfX, halfY] = reference.span.map(angle => Math.tan(angle * radians / 2));
    const right = (2 * point.x / sceneFrame.width - 1) * halfX;
    const up = (1 - 2 * point.y / sceneFrame.height) * halfY;
    const forward = Math.cos(pitch) - up * Math.sin(pitch);
    return {
        bearing: bearing + Math.atan2(right, forward),
        horizontal: Math.hypot(right, forward),
        vertical: Math.sin(pitch) + up * Math.cos(pitch)
    };
}

function attachStudyPoints(player, reference, sceneFrame) {
    const layer = document.getElementById("study-points");
    const card = document.getElementById("point-card");
    const close = document.getElementById("point-close");
    const kind = document.getElementById("point-kind");
    const title = document.getElementById("point-title");
    const text = document.getElementById("point-text");
    let active = null;

    function dismiss(restoreFocus = false) {
        if (!active) return;
        active.button.setAttribute("aria-expanded", "false");
        card.hidden = true;
        if (restoreFocus) active.button.focus({preventScroll: true});
        active = null;
    }

    function toggle(item) {
        const previous = active;
        dismiss();
        if (previous === item) return;
        active = item;
        const {point, button} = item;
        kind.textContent = point.history ? "История места" : (sceneFrame.category || "Архитектура");
        title.textContent = point.title;
        text.textContent = point.text;
        card.classList.toggle("history", !!point.history);
        card.classList.toggle("on-left", item.left > layer.clientWidth / 2);
        card.classList.toggle("on-top", item.top > layer.clientHeight / 2);
        card.hidden = false;
        card.scrollTop = 0;
        button.setAttribute("aria-expanded", "true");
        close.focus({preventScroll: true});
    }

    const items = sceneFrame.points.map(point => {
        const pin = document.createElement("div");
        pin.className = "study-pin" + (point.history ? " history" : "");
        const line = document.createElement("span");
        line.className = "point-line";
        const button = document.createElement("button");
        button.className = "point-button";
        button.type = "button";
        button.setAttribute("aria-label", (point.history ? "История. " : (sceneFrame.category || "Архитектура") + ". ") + point.title);
        button.setAttribute("aria-controls", card.id);
        button.setAttribute("aria-expanded", "false");
        button.title = point.title;
        button.textContent = point.history ? "i" : "+";
        pin.append(line, button);
        layer.insertBefore(pin, card);
        const item = {point, pin, line, button, ray: pointRay(point, reference, sceneFrame)};
        button.addEventListener("click", () => toggle(item));
        return item;
    });

    close.addEventListener("click", () => dismiss(true));
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && active) {
            event.preventDefault();
            dismiss(true);
        }
    });
    document.addEventListener("pointerdown", event => {
        if (!layer.contains(event.target)) dismiss();
    }, true);
    document.getElementById("reset-view").addEventListener("click", () => dismiss());

    // Перспективная проекция по направлению и углам обзора Яндекс Панорамы.
    let frame = 0;
    function draw() {
        frame = 0;
        const w = layer.clientWidth;
        const h = layer.clientHeight;
        if (!w || !h) return;
        const [bearing, pitch] = player.getDirection().map(angle => angle * radians);
        const [fx, fy] = player.getSpan().map((angle, axis) =>
            (axis === 0 ? w : h) / (2 * Math.tan(angle * radians / 2)));
        const occupied = [];
        const scale = Math.min(1, Math.max(.68, w / 960));
        for (const item of items) {
            const {ray, pin, point, line, button} = item;
            const delta = ray.bearing - bearing;
            const forward = ray.horizontal * Math.cos(delta);
            const depth = forward * Math.cos(pitch) + ray.vertical * Math.sin(pitch);
            const x = w / 2 + fx * ray.horizontal * Math.sin(delta) / depth;
            const y = h / 2 - fy * (ray.vertical * Math.cos(pitch) - forward * Math.sin(pitch)) / depth;
            if (!(depth > 0 && x >= 0 && x <= w && y >= 0 && y <= h)) {
                if (active === item) dismiss();
                pin.hidden = true;
                continue;
            }

            // Меняем сторону выноски возле края и при сближении соседних кнопок.
            let place = null;
            for (const angle of [0, 60, -60, 120, -120, 180, 90, -90]) {
                const a = angle * radians;
                const dx = (point.dx * Math.cos(a) - point.dy * Math.sin(a)) * scale;
                const dy = (point.dy * Math.cos(a) + point.dx * Math.sin(a)) * scale;
                const left = x + dx, top = y + dy;
                if (left < 22 || top < 22 || left > w - 22 || top > h - 48) continue;
                if (top < 96 && (left < 220 || left > w - 95)) continue;
                if (top > h - 105 && left < 220) continue;
                if (occupied.some(p => Math.hypot(left - p.left, top - p.top) < 44)) continue;
                place = {left, top, dx, dy};
                break;
            }
            if (!place) {
                if (active === item) dismiss();
                pin.hidden = true;
                continue;
            }
            occupied.push(place);
            const {left, top, dx, dy} = place;
            item.left = left;
            item.top = top;
            pin.hidden = false;
            pin.style.transform = `translate3d(${x}px,${y}px,0)`;
            line.style.width = Math.hypot(dx, dy) + "px";
            line.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
            button.style.transform = `translate(${dx}px,${dy}px) translate(-50%,-50%)`;
        }
    }

    function scheduleDraw() {
        if (!frame) frame = requestAnimationFrame(draw);
    }
    player.events.add("directionchange", scheduleDraw);
    player.events.add("spanchange", scheduleDraw);
    player.events.add("panoramachange", scheduleDraw);
    new ResizeObserver(scheduleDraw).observe(layer);
    layer.hidden = false;
    scheduleDraw();
}

