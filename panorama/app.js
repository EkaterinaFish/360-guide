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
const isSquare = parameters.get("scene") === "square1905";

document.title = "Панорама — " + stopTitle;
if (parameters.has("photo")) {
    fallbackImage.src = parameters.get("photo");
}

function showStatus(message) {
    status.textContent = message;
    status.hidden = false;
}

function showFallback(message) {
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
    return Object.create(source, {
        getConnectionArrows: { value: () => [] },
        getConnectionMarkers: { value: () => [] },
        getGraph: { value: () => null }
    });
}

function prepareSquareView(player) {
    const cityHall = [56.837197, 60.597564, 22];
    player.lookAt(cityHall);
    const reference = { direction: player.getDirection(), span: player.getSpan() };
    panoramaRoot.style.width = "";
    panoramaRoot.style.height = "";
    player.fitToViewport();
    const startSpan = player.getSpan();
    resetButton.addEventListener("click", () => {
        player.setSpan(startSpan);
        player.lookAt(cityHall);
    });
    resetButton.hidden = false;
    if (typeof attachSquarePoints === "function") {
        attachSquarePoints(player, reference);
    }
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
                if (isSquare && typeof squareFrame !== "undefined") {
                    panoramaRoot.style.width = squareFrame.width + "px";
                    panoramaRoot.style.height = squareFrame.height + "px";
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
                if (isSquare) prepareSquareView(player);
                const initialPanorama = player.getPanorama();
                player.events.add("panoramachange", () => {
                    if (player.getPanorama() !== initialPanorama) player.setPanorama(initialPanorama);
                });
                status.hidden = true;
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
