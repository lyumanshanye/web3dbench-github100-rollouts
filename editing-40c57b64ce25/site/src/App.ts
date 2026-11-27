import * as THREE from "three";
import Renderer from "./Renderer";
import FBO from "./FBO";
import AdvectionPass from "./passes/AdvectionPass";
import ClearPass from "./passes/ClearPass";
import CopyPass from "./passes/CopyPass";
import SplatPass from "./passes/SplatPass";
import DivergencePass from "./passes/DivergencePass";
import CurlPass from "./passes/CurlPass";
import VorticityPass from "./passes/VorticityPass";
import PressurePass from "./passes/PressurePass";
import GradientSubtractPass from "./passes/GradientSubtractPass";
import ColorRestrictionPass from "./passes/ColorRestrictionPass";
import * as EVENTS from "./consts/events";

interface RecordedSplat {
	x: number;
	y: number;
	dx: number;
	dy: number;
}

interface EmitterState {
	angle: number;
	height: number;
}

class App {
	private static readonly REPLAY_STEP = 1 / 60;
	private static readonly SPLATS_PER_SECOND = 60;

	public curlStrength = 60;
	public radius = -3;
	public densityDissipation = 0.93;
	public velocityDissipation = 0.98;
	public pressureDissipation = 0.8;
	public edge0 = 0.125;
	public edge1 = 0.75;
	public edge2 = 4.5;
	public color0 = "#f7e7c6";
	public color1 = "#d68e49";
	public color2 = "#a63725";
	public color3 = "#331e50";

	private _renderer: Renderer;
	private _clock: THREE.Clock;

	private _density: FBO;
	private _velocity: FBO;
	private _pressure: FBO;
	private _pixelated: FBO;
	private _curl: THREE.WebGLRenderTarget;
	private _divergence: THREE.WebGLRenderTarget;

	private _splatPass: SplatPass;
	private _colorResPass: ColorRestrictionPass;
	private _lastPos: THREE.Vector2;

	private _simRes = 128;
	private _dyeRes = 512;

	private _pressureIterations = 3;

	private _recording = false;
	private _replaying = false;
	private _auto = false;
	private _playbackFrame = 0;
	private _recordedSplats: RecordedSplat[] = [];
	private _replayFrameAccumulator = 0;
	private _autoClock = 0;
	private _autoSplatClock = 0;
	private _emitter: EmitterState | null = null;
	private _lastEmitted: RecordedSplat | null = null;
	private _hud: HTMLDivElement | null = null;

	constructor() {
		const canvasBox = document.querySelector("#app") as HTMLCanvasElement;

		this._clock = new THREE.Clock(true);
		this._renderer = new Renderer(canvasBox);

		this._composeFBO();
		this._onResize();
		this._composePass();
		this._setupControls();
		this._updatePalette();
		this._setupHud();

		window.addEventListener("mousemove", this._onMouseMove);
		window.addEventListener("touchmove", this._onTouchMove);
		window.addEventListener("keydown", this._onKeyDown);
		window.addEventListener("resize", this._onResize);
		(window as any).log_stat = this.logStat;
		requestAnimationFrame(this._render);
	}

	private _composeFBO() {
		const simRes = this._simRes;
		const dyeRes = this._dyeRes;

		this._density = new FBO(dyeRes, dyeRes, {
			type: THREE.FloatType,
			format: THREE.RGBAFormat,
			wrapS: THREE.RepeatWrapping,
			wrapT: THREE.RepeatWrapping,
		});
		this._velocity = new FBO(simRes, simRes, {
			type: THREE.FloatType,
			format: THREE.RGBAFormat,
			wrapS: THREE.RepeatWrapping,
			wrapT: THREE.RepeatWrapping,
		});
		this._pressure = new FBO(simRes, simRes, {
			type: THREE.FloatType,
			format: THREE.RGBAFormat,
			wrapS: THREE.RepeatWrapping,
			wrapT: THREE.RepeatWrapping,
		});
		this._curl = new THREE.WebGLRenderTarget(simRes, simRes, {
			type: THREE.HalfFloatType,
			format: THREE.RedFormat,
			minFilter: THREE.NearestFilter,
		});
		this._divergence = new THREE.WebGLRenderTarget(simRes, simRes, {
			type: THREE.HalfFloatType,
			format: THREE.RedFormat,
			minFilter: THREE.NearestFilter,
		});
		this._pixelated = new FBO(1, 1, {
			type: THREE.FloatType,
			format: THREE.RGBAFormat,
			minFilter: THREE.NearestFilter,
			magFilter: THREE.NearestFilter,
		});
	}

	private _composePass() {
		const renderer = this._renderer;
		const density = this._density;
		const velocity = this._velocity;
		const pressure = this._pressure;
		const divergence = this._divergence;
		const curl = this._curl;
		const pixelated = this._pixelated;

		const simRes = this._simRes;

		const lerpExtension = this._renderer.gl.getExtension("OES_texture_float_linear");

		this._splatPass = new SplatPass();

		const curlPass = new CurlPass(simRes);
		curlPass.on(EVENTS.BEFORE_RENDER, () => {
			curlPass.target = curl;
			curlPass.plane.updateUniforms({
				uVelocity: velocity.readTarget.texture,
			});
		});

		const vorticityPass = new VorticityPass(simRes);
		vorticityPass.on(EVENTS.BEFORE_RENDER, () => {
			vorticityPass.target = velocity.writeTarget;
			vorticityPass.plane.updateUniforms({
				uVelocity: velocity.readTarget.texture,
				uCurl: this.curlStrength,
				uCurlTex: curl.texture,
			});
		});
		vorticityPass.on(EVENTS.AFTER_RENDER, () => {
			velocity.swap();
		});

		const divergencePass = new DivergencePass(simRes);
		divergencePass.on(EVENTS.BEFORE_RENDER, () => {
			divergencePass.target = this._divergence;
			divergencePass.plane.updateUniforms({
				uVelocity: velocity.readTarget.texture,
			});
		});

		const clearPass = new ClearPass(this.pressureDissipation);
		clearPass.on(EVENTS.BEFORE_RENDER, () => {
			clearPass.target = pressure.writeTarget;
			clearPass.plane.updateUniforms({
				uTex: pressure.readTarget.texture,
			});
		});

		const pressurePass = new PressurePass(simRes);
		clearPass.on(EVENTS.AFTER_RENDER, () => {
			pressure.swap();
			pressurePass.plane.updateUniforms({
				uDivergence: divergence.texture,
			});

			for (let i = 0; i < this._pressureIterations; i++) {
				pressurePass.target = pressure.writeTarget;
				pressurePass.plane.updateUniforms({
					uPressure: pressure.readTarget.texture,
				});
				renderer.renderSinglePass(pressurePass);
				pressure.swap();
			}
		});

		const gradientSubtractPass = new GradientSubtractPass(simRes);
		gradientSubtractPass.on(EVENTS.BEFORE_RENDER, () => {
			gradientSubtractPass.target = velocity.writeTarget;
			gradientSubtractPass.plane.updateUniforms({
				uPressure: pressure.readTarget.texture,
				uVelocity: velocity.readTarget.texture,
			});
		});
		gradientSubtractPass.on(EVENTS.AFTER_RENDER, () => {
			velocity.swap();
		});

		const advectVelocityPass = new AdvectionPass(Boolean(lerpExtension), simRes);
		advectVelocityPass.on(EVENTS.BEFORE_RENDER, () => {
			advectVelocityPass.target = velocity.writeTarget;
			advectVelocityPass.plane.updateUniforms({
				uVelocity: velocity.readTarget.texture,
				uQty: velocity.readTarget.texture,
				uDissipation: this.velocityDissipation,
			});
		});
		advectVelocityPass.on(EVENTS.AFTER_RENDER, () => {
			velocity.swap();
		});

		const advectDensityPass = new AdvectionPass(Boolean(lerpExtension), simRes);
		advectDensityPass.on(EVENTS.BEFORE_RENDER, () => {
			advectDensityPass.target = density.writeTarget;
			advectDensityPass.plane.updateUniforms({
				uVelocity: velocity.readTarget.texture,
				uQty: density.readTarget.texture,
				uDissipation: this.densityDissipation,
			});
		});
		advectDensityPass.on(EVENTS.AFTER_RENDER, () => {
			density.swap();
		});

		const pixelatePass = new CopyPass();
		pixelatePass.on(EVENTS.BEFORE_RENDER, () => {
			pixelatePass.target = pixelated.writeTarget;
			pixelatePass.plane.updateUniforms({
				uTex: density.readTarget.texture,
			});
		});
		pixelatePass.on(EVENTS.AFTER_RENDER, () => {
			pixelated.swap();
		});

		const colorResPass = new ColorRestrictionPass();
		colorResPass.on(EVENTS.BEFORE_RENDER, () => {
			colorResPass.target = pixelated.writeTarget;
			colorResPass.plane.updateUniforms({
				uTex: pixelated.readTarget.texture,
			});
		});
		colorResPass.on(EVENTS.AFTER_RENDER, () => {
			pixelated.swap();
		});
		this._colorResPass = colorResPass;

		const copyPass = new CopyPass();
		copyPass.on(EVENTS.BEFORE_RENDER, () => {
			copyPass.plane.updateUniforms({
				uTex: pixelated.readTarget.texture,
			});
		});

		renderer.addPass(curlPass);
		renderer.addPass(vorticityPass);
		renderer.addPass(divergencePass);
		renderer.addPass(clearPass);
		renderer.addPass(gradientSubtractPass);
		renderer.addPass(advectVelocityPass);
		renderer.addPass(advectDensityPass);
		renderer.addPass(pixelatePass);
		renderer.addPass(colorResPass);
		renderer.addPass(copyPass);

		this._resetSimulation();
	}

	private _onMouseMove = (e: MouseEvent) => {
		const x = e.clientX;
		const y = e.clientY;

		this._processInput(x, y);
	}

	private _onTouchMove = (e: TouchEvent) => {
		const x = e.touches[0].clientX;
		const y = e.touches[0].clientY;

		this._processInput(x, y);
	}

	private _processInput(x: number, y: number) {
		if (!this._lastPos) {
			this._lastPos = new THREE.Vector2(x, y);
			return;
		}

		const size = this._renderer.size;
		const splat = this._makeSplat(
			x / size.x,
			1 - y / size.y,
			5 * (x - this._lastPos.x),
			-5 * (y - this._lastPos.y)
		);

		this._lastPos.set(x, y);

		if (this._replaying) {
			return;
		}
		if (this._recording) {
			this._recordedSplats.push(splat);
		}
		this._applySplat(splat);
	}

	private _makeSplat(x: number, y: number, dx: number, dy: number): RecordedSplat {
		return { x, y, dx, dy };
	}

	private _resetSimulation() {
		const renderer = this._renderer;
		const targets = [
			this._density.readTarget,
			this._density.writeTarget,
			this._velocity.readTarget,
			this._velocity.writeTarget,
			this._pressure.readTarget,
			this._pressure.writeTarget,
			this._pixelated.readTarget,
			this._pixelated.writeTarget,
		];
		const clearColor = new THREE.Color(0, 0, 0);
		const previousClearAlpha = renderer.renderer.getClearAlpha();

		renderer.renderer.setClearColor(clearColor, 0);
		targets.forEach(target => renderer.renderer.setRenderTarget(target));
		renderer.renderer.clear(true, false, false);
		renderer.renderer.setClearAlpha(previousClearAlpha);
		renderer.renderer.setRenderTarget(null);
	}

	private _applySplat(splat: RecordedSplat) {
		const renderer = this._renderer;
		const splatPass = this._splatPass;
		const velocity = this._velocity;
		const density = this._density;

		splatPass.target = velocity.writeTarget;
		splatPass.plane.updateUniforms({
			uTex: velocity.readTarget.texture,
			uAspect: renderer.aspect,
			uPoint: new THREE.Vector2(splat.x, splat.y),
			uCol: new THREE.Vector3(splat.dx, splat.dy, 1),
			uInvRadius: 1 / Math.pow(10, this.radius),
		});
		renderer.renderSinglePass(splatPass);

		splatPass.target = density.writeTarget;
		splatPass.plane.updateUniforms({
			uTex: density.readTarget.texture,
			uCol: new THREE.Vector3().setScalar(10),
		});
		renderer.renderSinglePass(splatPass);

		velocity.swap();
		density.swap();
		this._lastEmitted = splat;
	}

	private _autoScreenPoint() {
		const emitter = this._emitter || { angle: 0, height: 0 };
		const aspect = this._renderer.aspect;
		const cosAngle = Math.cos(emitter.angle);
		return {
			x: 0.5 + 0.36 * cosAngle / aspect,
			y: 0.5 + 0.2 * Math.sin(emitter.height) * Math.sin(emitter.angle),
			dx: -0.36 * Math.sin(emitter.angle) / aspect,
			dy: 0.2 * Math.sin(emitter.height) * Math.cos(emitter.angle),
		};
	}

	private _emitAutoSplat(dt: number) {
		if (!this._emitter) {
			return;
		}
		const point = this._autoScreenPoint();
		const splat = this._makeSplat(point.x, point.y, point.dx * dt, point.dy * dt);
		this._applySplat(splat);
	}

	private _updateAuto(delta: number) {
		const dt = this._replaying ? App.REPLAY_STEP : delta;
		this._autoClock += dt;
		const angle = this._autoClock * Math.PI * 0.5;
		this._emitter = {
			angle,
			height: 0.6 * Math.sin(angle * 1.7),
		};

		this._autoSplatClock += dt;
		const interval = 1 / App.SPLATS_PER_SECOND;
		while (this._autoSplatClock >= interval) {
			this._autoSplatClock -= interval;
			this._emitAutoSplat(interval);
		}
	}

	private _getEmitterPosition(): [number, number, number] {
		const emitter = this._emitter || { angle: 0, height: 0 };
		const radius = 1.55;
		return [
			round(radius * Math.cos(emitter.angle)),
			round(1.2 + emitter.height),
			round(radius * Math.sin(emitter.angle)),
		];
	}

	private _getEmitterScreen(): [number, number] {
		const point = this._autoScreenPoint();
		return [
			round(THREE.MathUtils.clamp(point.x, 0, 1)),
			round(THREE.MathUtils.clamp(1 - point.y, 0, 1)),
		];
	}

	private _stepReplay(delta: number) {
		const splats = this._recordedSplats;
		if (splats.length === 0) {
			return;
		}

		const step = App.REPLAY_STEP;
		this._replayFrameAccumulator += delta;
		while (this._replayFrameAccumulator + 1e-9 >= step) {
			this._replayFrameAccumulator -= step;
			const finishedLoop = this._playbackFrame >= splats.length;
			if (finishedLoop) {
				this._playbackFrame = 0;
				this._resetSimulation();
			}
			this._applySplat(splats[this._playbackFrame]);
			this._playbackFrame++;
		}
	}

	private _render = (): void => {
		const renderer = this._renderer;
		const delta = Math.min(this._clock.getDelta(), 0.1); // In seconds
		const simDelta = this._replaying ? App.REPLAY_STEP : delta;

		if (this._auto) {
			this._updateAuto(delta);
		}
		if (this._replaying) {
			this._stepReplay(delta);
		}

		renderer.update(simDelta * 1000);
		renderer.render();
		this._updateHud();

		requestAnimationFrame(this._render);
	}

	private _onKeyDown = (e: KeyboardEvent) => {
		if (e.repeat) {
			return;
		}
		switch (e.key.toLowerCase()) {
			case "r":
				this._toggleRecording();
				break;
			case "p":
				this._toggleReplay();
				break;
			case "c":
				this._clearRecording();
				break;
			case "a":
				this._toggleAuto();
				break;
			default:
				return;
		}
		e.preventDefault();
	}

	private _toggleRecording() {
		this._recording = !this._recording;
		if (this._recording) {
			this._replaying = false;
			this._recordedSplats = [];
			this._resetPlayback();
		}
	}

	private _toggleReplay() {
		if (this._recordedSplats.length === 0) {
			this._replaying = false;
			return;
		}
		this._replaying = !this._replaying;
		this._recording = false;
		this._resetPlayback();
		if (this._replaying) {
			this._resetSimulation();
		}
	}

	private _resetPlayback() {
		this._playbackFrame = 0;
		this._replayFrameAccumulator = 0;
	}

	private _clearRecording() {
		this._recordedSplats = [];
		this._recording = false;
		this._replaying = false;
		this._lastEmitted = null;
		this._resetPlayback();
	}

	private _toggleAuto() {
		this._auto = !this._auto;
		if (this._auto && !this._emitter) {
			this._autoClock = 0;
			this._autoSplatClock = 0;
			this._updateAuto(0);
		}
	}

	private logStat = () => {
		const mode = this._replaying
			? "replay"
			: this._recording
				? "record"
				: this._auto
					? "auto"
					: "idle";
		const emitter3D = this._getEmitterPosition();
		const emitterScreen = this._getEmitterScreen();
		const lastSplat = this._lastEmitted
			? [round(this._lastEmitted.x), round(this._lastEmitted.y)]
			: null;

		return JSON.stringify({
			mode,
			playbackFrame: this._playbackFrame,
			replayStep: App.REPLAY_STEP,
			splatsRecorded: this._recordedSplats.length,
			emitter3D,
			emitterScreen,
			lastSplat,
		});
	}

	private _setupHud() {
		const hud = document.createElement("div");
		hud.id = "fluid-status";
		hud.textContent = "R record | P replay | C clear | A auto";
		document.body.appendChild(hud);
		this._hud = hud;
	}

	private _updateHud() {
		if (!this._hud) {
			return;
		}
		const mode = this._replaying
			? `REPLAY ${this._playbackFrame}`
			: this._recording
				? `REC ${this._recordedSplats.length}`
				: this._auto
					? "AUTO"
					: "IDLE";
		const text = `${mode} | R record | P replay | C clear | A auto`;
		if (this._hud.textContent !== text) {
			this._hud.textContent = text;
		}
	}

	private _onResize = () => {
		const width = window.innerWidth;
		const height = window.innerHeight;

		this._renderer.resize(width, height);
		this._pixelated.resize(width / 8, height / 8);
	}

	private _setupControls() {
		// @ts-ignore
		const gui = new dat.GUI();

		gui.add(this, "curlStrength", 0, 100);
		gui.add(this, "radius", -5, 0);
		gui.add(this, "densityDissipation", 0, 1);
		gui.add(this, "velocityDissipation", 0, 1);
		gui.add(this, "pressureDissipation", 0, 1);

		const f1 = gui.addFolder("color");
		f1.add(this, "edge0", 0, 5).onChange(this._updatePalette);
		f1.add(this, "edge1", 0, 5).onChange(this._updatePalette);
		f1.add(this, "edge2", 0, 5).onChange(this._updatePalette);
		f1.addColor(this, "color0").onChange(this._updatePalette);
		f1.addColor(this, "color1").onChange(this._updatePalette);
		f1.addColor(this, "color2").onChange(this._updatePalette);
		f1.addColor(this, "color3").onChange(this._updatePalette);
		f1.open();
	}

	private _updatePalette = () => {
		const palette = [
			new THREE.Color(this.color0),
			new THREE.Color(this.color1),
			new THREE.Color(this.color2),
			new THREE.Color(this.color3),
		].map(col => {
			const vec4 = new THREE.Vector4().fromArray(col.toArray());
			vec4.w = 1;
			return vec4;
		});
		this._colorResPass.plane.updateUniforms({
			uEdge0: this.edge0,
			uEdge1: this.edge1,
			uEdge2: this.edge2,
			uPalette: palette,
		});
	}
}

function round(value: number) {
	return Math.round(value * 1e5) / 1e5;
}

export default App;
