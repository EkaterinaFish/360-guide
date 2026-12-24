"use strict";

const parameters = new URLSearchParams(window.location.search);
const coordinates = [
    Number(parameters.get("lat")) || 56.838961,
    Number(parameters.get("lon")) || 60.605783
];
const stopTitle = parameters.get("title") || "Дом Севастьянова";
const fallbackImage = document.getElementById("fallback-image");
const status = document.getElementById("status");
const resetButton = document.getElementById("reset-view");
const studyPoints = document.getElementById("study-points");
const panoramaRoot = document.getElementById("panorama");
const sceneId = parameters.get("scene");
const placement = sceneId === "placement";
const lesson = historicLessons.find(stop => stop.id === sceneId);
const studyFrame = lesson ? {width: 720, height: 416, ...lesson.frame}
    : sceneId === "square1905" ? squareFrame : null;

document.title = "Панорама — " + stopTitle;
if (parameters.has("photo")) {
    fallbackImage.src = parameters.get("photo");
}

function showStatus(message) {
    status.textContent = message;
    status.hidden = false;
}

function showFallback(message) {
    if (placement) window.frameElement?.dispatchEvent(new CustomEvent("practice-error"));
    resetButton.hidden = true;
    studyPoints.hidden = true;
    panoramaRoot.hidden = true;
    if (parameters.has("photo")) {
        fallbackImage.alt = "Демонстрационное фото: " + stopTitle;
        fallbackImage.hidden = false;
        showStatus(message + " Показано фото остановки.");
    } else {
        showStatus(message);
    }
}

// IPanorama: оставляем плееру исходную съёмку и управление обзором,
// но не передаём связи с другими точками, включая быстрый переход по улице.
function atOnePosition(source) {
    return {
        getAngularBBox: () => source.getAngularBBox(),
        getCoordSystem: () => source.getCoordSystem(),
        getDefaultDirection: () => source.getDefaultDirection(),
        getDefaultSpan: () => source.getDefaultSpan(),
        getName: () => source.getName(),
        getPosition: () => source.getPosition(),
        getTileLevels: () => source.getTileLevels(),
        getTileSize: () => source.getTileSize(),
        getConnectionArrows: () => [],
        getConnectionMarkers: () => [],
        getMarkers: () => [],
        getGraph: () => null
    };
}

function prepareStudyView(player, scene) {
    const aim = () => lesson ? player.setDirection(studyFrame.direction) : player.lookAt([56.837197, 60.597564, 22]);
    aim();
    const reference = { direction: player.getDirection(), span: player.getSpan() };
    panoramaRoot.style.width = "";
    panoramaRoot.style.height = "";
    player.fitToViewport();
    if (studyFrame.zoom) {
        const ratio = panoramaRoot.clientWidth / panoramaRoot.clientHeight;
        const vertical = studyFrame.zoom;
        const horizontal = 360 / Math.PI * Math.atan(ratio * Math.tan(vertical * Math.PI / 360));
        player.setSpan([horizontal, vertical]);
    }
    const startSpan = player.getSpan();
    resetButton.addEventListener("click", () => {
        player.setSpan(startSpan);
        aim();
    });
    resetButton.hidden = false;
    // Если Яндекс заменит точку съёмки, прежние метки укажут на чужие детали.
    if (lesson && scene.getPosition().slice(0, 2).some((n, i) => Math.abs(n - lesson.point[i]) > 0.000015)) {
        showStatus("Ракурс съёмки изменился. Изучите детали в портфеле экскурсовода.");
        return;
    }
    attachStudyPoints(player, reference, studyFrame);
}

function init() {
    if (!ymaps.panorama.isSupported()) {
        showFallback("Ваш браузер не поддерживает отображение панорам.");
        return;
    }

    ymaps.panorama.locate(coordinates).then(
        function (panoramas) {
            if (panoramas.length === 0) {
                showFallback("Панорама Яндекс Карт рядом с этой остановкой не найдена.");
                return;
            }

            try {
                const scene = atOnePosition(panoramas[0]);
                // На время вычисления направлений воспроизводим размеры кадра разметки.
                if (studyFrame) {
                    panoramaRoot.style.width = studyFrame.width + "px";
                    panoramaRoot.style.height = studyFrame.height + "px";
                }
                const player = new ymaps.panorama.Player(
                    "panorama",
                    scene,
                    {
                        direction: "auto",
                        hotkeysEnabled: false,
                        controls: [],
                        suppressMapOpenBlock: true
                    }
                );
                status.hidden = true;
                if (placement) {
                    player.lookAt([56.837197, 60.597564, 22]);
                    const head = player.getDirection()[0];
                    player.setDirection([head, -4]);
                    window.frameElement?.dispatchEvent(new CustomEvent("practice-ready", {
                        detail: { player, head, position: scene.getPosition() }
                    }));
                }
                if (studyFrame) prepareStudyView(player, scene);
                const initialPanorama = player.getPanorama();
                player.events.add("panoramachange", () => {
                    if (player.getPanorama() !== initialPanorama) player.setPanorama(initialPanorama);
                });
                fallbackImage.hidden = true;
                player.events.add("error", function () {
                    showFallback("Произошла ошибка отображения панорамы.");
                });
            } catch (error) {
                showFallback("Не удалось создать плеер панорамы.");
                console.error(error);
            }
        },
        function (error) {
            showFallback("Не удалось загрузить панораму.");
            console.error(error);
        }
    );
}

if (typeof ymaps === "undefined") {
    showFallback("API Яндекс Карт не загрузился. Проверьте подключение и API-ключ.");
} else {
    ymaps.ready(init);
}
