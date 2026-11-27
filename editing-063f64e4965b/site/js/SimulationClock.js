/*
Keeps the simulation on its own clock so pausing and changing speed never
reset the positions of the solar system. One simulated second at 1x equals
ten simulated days.
*/
function SimulationClock() {
    const DAYS_PER_SECOND = 10;
    const self = this;

    let paused = true;
    let speed = 1;
    let elapsedSeconds = 0;
    let lastTimestamp = null;
    const listeners = [];

    this.start = function (timestamp) {
        if (!paused) return;
        paused = false;
        lastTimestamp = timestamp;
        notify();
    };

    this.togglePause = function (timestamp) {
        if (paused) {
            self.start(timestamp);
        } else {
            paused = true;
            lastTimestamp = null;
            notify();
        }
    };

    this.setSpeed = function (newSpeed) {
        if (newSpeed !== 0.5 && newSpeed !== 1 && newSpeed !== 2) return;
        speed = newSpeed;
        notify();
    };

    this.advance = function (timestamp) {
        if (!paused && lastTimestamp !== null) {
            const deltaSeconds = Math.max(0, (timestamp - lastTimestamp) / 1000);
            elapsedSeconds += deltaSeconds * speed;
        }
        if (!paused) lastTimestamp = timestamp;
    };

    this.getState = function () {
        return {
            paused: paused,
            speed: speed,
            days: elapsedSeconds * DAYS_PER_SECOND
        };
    };

    this.addListener = function (listener) {
        listeners.push(listener);
        listener(this.getState());
    };

    function notify() {
        const state = self.getState();
        for (let i = 0; i < listeners.length; i++) listeners[i](state);
    }
}
