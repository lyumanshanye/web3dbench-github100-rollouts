/*
the main has three basic responsibilities:
    * create the SceneManager, while passing a canvas to it (so that SceneManager won’t have to meddle with the DOM).
    * attach listeners to the DOM events we care about (such as windowresize or mousemove).
    * start the render loop, by calling requestAnimationFrame().

*/

// run node server:  http-server --cors -o -c-1

const canvas = document.querySelector('#canvas');
const simulationClock = new SimulationClock();
const sceneManager = new SceneManager(canvas);

setupTimeControls();
bindEventListeners();
render();

function setupTimeControls() {
    const controls = document.getElementById('timeControls');
    const pauseButton = document.getElementById('pauseButton');
    const speedPicker = document.getElementById('speedPicker');
    const dayReadout = document.getElementById('dayReadout');

    pauseButton.addEventListener('click', function () {
        simulationClock.togglePause(performance.now());
    });

    speedPicker.addEventListener('change', function () {
        simulationClock.setSpeed(Number(speedPicker.value));
    });

    simulationClock.addListener(function (state) {
        pauseButton.textContent = state.paused ? 'Resume' : 'Pause';
        pauseButton.setAttribute('aria-pressed', String(state.paused));
        speedPicker.value = String(state.speed);
    });

    // GO AHEAD starts the simulation on its first click.
    document.getElementById('loadButton').addEventListener('click', function () {
        simulationClock.start(performance.now());
    });

    function updateDayReadout() {
        dayReadout.textContent = simulationClock.getState().days.toFixed(1);
    }

    updateDayReadout();
    setInterval(updateDayReadout, 50);

    window.getSimulationState = function () {
        return simulationClock.getState();
    };

    window.getPlanetTransforms = function () {
        return sceneManager.getPlanetTransforms();
    };
    controls.hidden = false;
}

function bindEventListeners() {
    window.onresize = resizeCanvas;
    resizeCanvas();
}

function resizeCanvas() {
    canvas.style.width = '100%';
    canvas.style.height = '100%';

    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    sceneManager.onWindowResize();
}

function render(time) {
    simulationClock.advance(time);
    sceneManager.update(time, simulationClock.getState().days);
    requestAnimationFrame(render);
}
