
"use strict";

const coordinates = [56.8389, 60.6057];

const checkpoint = document.getElementById("checkpoint");
const taskWindow = document.getElementById("task-window");
const closeTask = document.getElementById("close-task");
const completeTask = document.getElementById("complete-task");
const progress = document.getElementById("progress");
const status = document.getElementById("status");

let player = null;
let taskCompleted = false;

function showStatus(message) {
    status.textContent = message;
    status.hidden = false;
}

function init() {
    if (!ymaps.panorama.isSupported()) {
        showStatus(
            "Ваш браузер не поддерживает отображение панорам."
        );
        return;
    }

    ymaps.panorama.locate(coordinates).then(
        function (panoramas) {
            if (panoramas.length === 0) {
                showStatus(
                    "В выбранной точке панорамы не найдены."
                );
                return;
            }

            try {
                player = new ymaps.panorama.Player(
                    "panorama",
                    panoramas[0],
                    {
                        direction: "auto"
                    }
                );

                status.hidden = true;
                checkpoint.hidden = false;
                const group = mountGroupPlacement(player);

                player.events.add("error", function () {
                    checkpoint.hidden = true;
                    group.setVisible(false);

                    showStatus(
                        "Произошла ошибка отображения панорамы."
                    );
                });

                player.events.add(
                    "panoramachange",
                    function () {
                        const atCheckpoint = player.getPanorama() === panoramas[0];
                        checkpoint.hidden = !atCheckpoint;
                        group.setVisible(atCheckpoint);
                    }
                );

            } catch (error) {
                checkpoint.hidden = true;
                showStatus("Не удалось создать плеер панорамы.");
                console.error(error);
            }
        },
        function (error) {
            showStatus("Не удалось загрузить панораму.");
            console.error(error);
        }
    );
}

checkpoint.addEventListener("click", function () {
    taskWindow.showModal();
});

closeTask.addEventListener("click", function () {
    taskWindow.close();
});

completeTask.addEventListener("click", function () {
    if (!taskCompleted) {
        taskCompleted = true;

        checkpoint.classList.add("completed");
        checkpoint.textContent = "✓";

        checkpoint.setAttribute(
            "aria-label",
            "Контрольная точка 1 выполнена"
        );

        progress.textContent = "Пройдено: 1 / 1";
        completeTask.disabled = true;
        completeTask.textContent = "Задание выполнено";
    }

    taskWindow.close();
});

if (typeof ymaps === "undefined") {
    showStatus(
        "API Яндекс Карт не загрузился. Проверьте подключение и API-ключ."
    );
} else {
    ymaps.ready(init);
}
