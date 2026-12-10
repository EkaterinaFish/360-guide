"use strict";

function mountGroupPlacement(player) {
    const layer = document.getElementById("group-placement");
    const template = document.getElementById("guide-figure");
    const radians = Math.PI / 180;
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const wrap = angle => ((angle % 360) + 360) % 360;
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    let frame;
    let placed = false;

    function directionVector(bearing, pitch) {
        const azimuth = bearing * radians;
        const elevation = pitch * radians;
        return [
            Math.sin(azimuth) * Math.cos(elevation),
            Math.sin(elevation),
            Math.cos(azimuth) * Math.cos(elevation)
        ];
    }

    function camera() {
        const { width, height, left, top } = layer.getBoundingClientRect();
        const [bearing, pitch] = player.getDirection();
        const [horizontalSpan, verticalSpan] = player.getSpan();
        return {
            width, height, left, top,
            forward: directionVector(bearing, pitch),
            right: directionVector(bearing + 90, 0),
            up: directionVector(bearing, pitch + 90),
            fx: width / (2 * Math.tan(clamp(horizontalSpan, 1, 175) * radians / 2)),
            fy: height / (2 * Math.tan(clamp(verticalSpan, 1, 175) * radians / 2))
        };
    }

    function project(angles, view) {
        const direction = directionVector(...angles);
        const depth = dot(direction, view.forward);
        if (depth <= 0.02) return null;
        return [
            view.width / 2 + view.fx * dot(direction, view.right) / depth,
            view.height / 2 - view.fy * dot(direction, view.up) / depth
        ];
    }

    function unproject(x, y, view) {
        const horizontal = (x - view.width / 2) / view.fx;
        const vertical = (view.height / 2 - y) / view.fy;
        const [east, up, north] = view.forward.map((value, i) =>
            value + horizontal * view.right[i] + vertical * view.up[i]);
        return [
            wrap(Math.atan2(east, north) / radians),
            Math.atan2(up, Math.hypot(east, north)) / radians
        ];
    }

    const figures = Array.from({ length: 5 }, (_, i) => {
        const button = template.content.firstElementChild.cloneNode(true);
        const gradient = button.querySelector("linearGradient");
        gradient.id = `guide-figure-shade-${i}`;
        button.querySelector("g").setAttribute("fill", `url(#${gradient.id})`);
        button.setAttribute("aria-label", `Экскурсант ${i + 1}. Для перемещения используйте стрелки`);
        const figure = { button, angles: [0, 0] };
        bindDrag(figure);
        layer.append(button);
        return figure;
    });

    function bindDrag(figure) {
        const { button } = figure;
        let drag;
        button.addEventListener("pointerdown", event => {
            if (event.button !== 0 || drag) return;
            const view = camera();
            const point = project(figure.angles, view);
            if (!point) return;
            drag = {
                id: event.pointerId,
                dx: point[0] + view.left - event.clientX,
                dy: point[1] + view.top - event.clientY
            };
            button.setPointerCapture(event.pointerId);
        });
        button.addEventListener("pointermove", event => {
            if (drag?.id !== event.pointerId) return;
            const view = camera();
            const x = clamp(event.clientX - view.left + drag.dx, 8, view.width - 8);
            const y = clamp(event.clientY - view.top + drag.dy, 8, view.height - 8);
            figure.angles = unproject(x, y, view);
            scheduleRender();
        });
        button.addEventListener("lostpointercapture", event => {
            if (drag?.id === event.pointerId) drag = undefined;
        });
        button.addEventListener("keydown", event => {
            const delta = {
                ArrowLeft: [-1, 0], ArrowRight: [1, 0],
                ArrowUp: [0, 1], ArrowDown: [0, -1]
            }[event.key];
            if (!delta) return;
            event.preventDefault();
            figure.angles = [
                wrap(figure.angles[0] + delta[0]),
                clamp(figure.angles[1] + delta[1], -89, 89)
            ];
            scheduleRender();
        });
    }

    function placeFigures(view) {
        figures.forEach((figure, i) => {
            figure.angles = unproject(view.width * (0.18 + i * 0.16), view.height * (i % 2 ? 0.82 : 0.76), view);
        });
        placed = true;
    }

    function render() {
        frame = undefined;
        if (layer.hidden) return;
        const view = camera();
        if (!view.width || !view.height) return;
        if (!placed) placeFigures(view);
        for (const { button, angles } of figures) {
            const point = project(angles, view);
            const [x, y] = point ?? [0, 0];
            button.hidden = !point || x < -30 || x > view.width + 30 || y < 0 || y > view.height + 110;
            if (button.hidden) continue;
            button.style.left = `${x}px`;
            button.style.top = `${y}px`;
            button.style.setProperty("--figure-scale", clamp(view.fy / 380, 0.55, 1.8));
        }
    }

    function scheduleRender() {
        frame ??= requestAnimationFrame(render);
    }

    function setVisible(visible) {
        layer.hidden = !visible;
        scheduleRender();
    }

    layer.querySelector(".group-reset").addEventListener("click", () => {
        placed = false;
        scheduleRender();
    });
    player.events.add("directionchange", scheduleRender);
    player.events.add("spanchange", scheduleRender);
    player.events.add("destroy", () => setVisible(false));
    const observer = new ResizeObserver(scheduleRender);
    observer.observe(layer);
    player.events.add("destroy", () => observer.disconnect());
    setVisible(true);
    return { setVisible };
}
