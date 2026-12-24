import {
  BufferGeometry,
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  Quaternion,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import type { Daylight } from '../season/daylight';
import type { Season } from '../season/season';
import { Point, assignVariants, placeLandmarks, worldRadius } from './layout';
import { Lamp, bakeLamps, halos, lampsIn, moved, swarm } from './lamps';
import { moodFor } from './lighting';
import { Rand, between, hash, pick, seeded } from './random';
import { Sculpt, glowMaterial, lampPower, plainMaterial, solidMaterial } from './sculpt';
import { THEMES } from './seasons';
import { Motion, Obstacle, restOn, steer } from './steering';
import { Terrain, foamRing, landmarkRadius } from './terrain';
import { SceneBuilder, Theme } from './theme';
import { Traveller, createTraveller } from './traveller';

/** Index used for the home; projects start at 0. */
export const HOME = -1;

export interface SignSpot {
  x: number;
  y: number;
  /** True when the sign stands over the landmark instead of in front of it. */
  above: boolean;
  onScreen: boolean;
  /** How far the traveller is, and in which direction the landmark lies on the screen. */
  distance: number;
  angle: number;
}

export interface WorldEvents {
  /** The pointer or the traveller reached a landmark, or left it. */
  focus(index: number | null): void;
  open(index: number): void;
  /** Called after each drawn frame, to move labels. */
  frame(): void;
  /** The graphics card dropped the picture, and later gave it back. */
  lost(): void;
  restored(): void;
}

export interface WorldOptions {
  canvas: HTMLCanvasElement;
  season: Season;
  projects: readonly string[];
  /** Landmark next to which the traveller starts. */
  startAt: number;
  calm: boolean;
  /** The light of this moment. */
  daylight: () => Daylight;
  events: WorldEvents;
}

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};
const CAMERA_ANGLE = 0.86;
const TAP_DISTANCE = 8;
/** Seconds between two looks at the clock. */
const CLOCK_STEP = 10;
/** Directions from the middle of a landmark in which lanterns stand, clear of its sign. */
const LANTERNS = [0.18, 0.82, 1.2, 1.8].map((turn) => turn * Math.PI);

export class World {
  private readonly theme: Theme;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(36, 1, 1, 260);
  private readonly sun = new DirectionalLight();
  private readonly ambient = new HemisphereLight();
  private readonly sky = new Color();
  private readonly fog = new Fog(0, 95, 165);
  private readonly soil: Mesh;
  private readonly landmarks: Group[] = [];
  private readonly scattered: { mesh: InstancedMesh; lights: Sculpt }[] = [];
  /** Snowflakes, petals and foam: drawn without light, so they are darkened by hand. */
  private readonly unlit = [plainMaterial];
  /** Everything that shows only in the dark. Made when it first gets dark. */
  private night: { parts: Object3D[]; shines: PointsMaterial[]; torch: PointLight } | null = null;
  private nextLook = 0;
  private readonly traveller: Traveller;
  private readonly places: Point[];
  private readonly terrain: Terrain;
  private readonly radius: number;
  private readonly obstacles: Obstacle[];
  private readonly animations: ((time: number) => void)[] = [];
  private readonly listeners = new AbortController();
  private readonly resizer: ResizeObserver;
  private readonly raycaster = new Raycaster();
  private readonly ground = new Plane(new Vector3(0, 1, 0), 0);

  private motion: Motion;
  private pointer: Vector2 | null = null;
  private pressedAt: Vector2 | null = null;
  private goal: Point | null = null;
  private readonly keys = new Set<string>();
  private focused: number | null = null;
  private paused = true;
  private zoom = 0.72;
  private time = 0;
  private last = 0;
  private slowFrames = 0;
  private request = 0;
  private readonly look = new Vector3();

  constructor(private readonly options: WorldOptions) {
    const { canvas, season, projects, startAt } = options;
    this.theme = THEMES[season];
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    this.places = placeLandmarks(projects.length);
    this.radius = worldRadius(this.places);
    this.terrain = new Terrain(this.theme, this.places, this.radius);
    this.obstacles = [{ x: 0, z: 0 }, ...this.places].map((p) => ({ ...p, radius: landmarkRadius(this.theme) }));

    this.scene.background = this.sky;
    this.scene.fog = this.fog;
    this.addLights();
    this.soil = this.addGround();
    this.addLandmark(this.theme.home, { x: 0, z: 0 }, hash('home'));
    const variants = assignVariants(projects, this.theme.landmarks.length);
    this.places.forEach((place, i) => this.addLandmark(this.theme.landmarks[variants[i]], place, hash(projects[i])));
    this.addScatter(seeded(hash(season)));
    this.addAir(seeded(7));

    this.traveller = createTraveller(this.theme.traveller);
    this.traveller.lamp.visible = false;
    this.scene.add(this.traveller.body);
    const last = this.places[startAt];
    const start = last ? this.besides(last) : { x: 0, z: landmarkRadius(this.theme) + 1.4 };
    this.motion = { ...start, vx: 0, vz: 0, heading: this.traveller.restHeading };

    this.listen(canvas);
    this.resizer = new ResizeObserver(() => this.resize());
    this.resizer.observe(canvas);
    this.resize();
    this.moveCamera(1);
    this.request = requestAnimationFrame(this.tick);
  }

  /** While a scroll is open the traveller only walks to a goal, not after the pointer. */
  setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.goal = null;
      this.keys.clear();
    }
  }

  /** Walks to a landmark without the pointer. */
  travelTo(index: number): void {
    const place = this.places[index] ?? { x: 0, z: 0 };
    this.pointer = null;
    this.goal = this.besides(place);
  }

  /** Where the sign of a landmark goes. Off the screen, that is the edge nearest to the landmark. */
  signSpot(index: number, focused: boolean): SignSpot {
    const place = this.places[index];
    const { clientWidth: width, clientHeight: height } = this.options.canvas;
    const dx = place.x - this.look.x;
    // The camera looks down at an angle, so depth takes less of the screen than width.
    const dy = (place.z - this.look.z) * Math.sin(CAMERA_ANGLE);
    const point = new Vector3(place.x, 0, place.z).project(this.camera);
    const onScreen = Math.abs(point.x) < 1 && Math.abs(point.y) < 1 && point.z < 1;
    const spot = { above: focused && onScreen, onScreen, distance: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) };
    if (!onScreen) {
      const reach = Math.min(width / 2 / Math.abs(dx || 1e-6), height / 2 / Math.abs(dy || 1e-6));
      return { ...spot, x: width / 2 + dx * reach, y: height / 2 + dy * reach };
    }
    const anchor = focused ? new Vector3(place.x, 6.5, place.z - 2) : new Vector3(place.x, 0, place.z + (this.theme.water ? 4 : 5.2));
    anchor.project(this.camera);
    return { ...spot, x: ((anchor.x + 1) / 2) * width, y: ((1 - anchor.y) / 2) * height };
  }

  dispose(): void {
    cancelAnimationFrame(this.request);
    this.listeners.abort();
    this.resizer.disconnect();
    this.scene.traverse((item) => {
      if (!(item instanceof Mesh || item instanceof Points)) return;
      (item.geometry as BufferGeometry).dispose();
      (item.material as Material).dispose();
      if (item instanceof Points) (item.material as PointsMaterial).map?.dispose();
      if (item instanceof InstancedMesh) item.dispose();
    });
    this.sun.shadow.dispose();
    this.renderer.dispose();
  }

  /** A spot at the front right of a landmark, clear of its sign. */
  private besides(place: Point): Point {
    const step = (landmarkRadius(this.theme) + 1.2) * Math.SQRT1_2;
    return { x: place.x + step, z: place.z + step };
  }

  private readonly tick = (now: number): void => {
    this.request = requestAnimationFrame(this.tick);
    const elapsed = this.last ? (now - this.last) / 1000 : 0;
    this.last = now;
    const dt = Math.min(elapsed, 0.05);
    this.time += dt;
    this.adaptQuality(elapsed);
    if (now >= this.nextLook) {
      this.nextLook = now + CLOCK_STEP * 1000;
      this.applyLight(this.options.daylight());
    }

    const before = this.motion;
    this.motion = steer(before, this.target(), {
      dt,
      maxSpeed: this.traveller.maxSpeed,
      agility: this.traveller.agility,
      restHeading: this.traveller.restHeading,
      obstacles: this.obstacles,
      worldRadius: this.radius,
    });
    const { x, z, vx, vz, heading } = this.motion;
    const turn = dt ? Math.atan2(Math.sin(heading - before.heading), Math.cos(heading - before.heading)) / dt : 0;
    const { y, pitch } = this.theme.water ? { y: 0, pitch: 0 } : restOn(this.terrain.heightAt, this.motion, this.traveller.length);
    this.traveller.body.position.set(x, y, z);
    this.traveller.body.rotation.set(pitch, heading, 0, 'YXZ');
    this.traveller.animate(this.time, Math.min(1, Math.hypot(vx, vz) / this.traveller.maxSpeed), turn);

    if (!this.options.calm) this.animations.forEach((animate) => animate(this.time));
    this.moveCamera(1 - Math.exp(-3.2 * dt));
    this.setFocus(this.paused ? null : this.landmarkInReach());
    this.renderer.render(this.scene, this.camera);
    this.options.events.frame();
  };

  /** Where the traveller wants to go: keys first, then the pointer, then a chosen goal. */
  private target(): Point | null {
    if (this.paused) return this.goal;
    if (this.keys.size) {
      const step = [...this.keys].reduce((sum, key) => [sum[0] + KEYS[key][0], sum[1] + KEYS[key][1]], [0, 0]);
      return { x: this.motion.x + step[0] * 12, z: this.motion.z + step[1] * 12 };
    }
    return this.pointer ? this.groundUnder(this.pointer) : this.goal;
  }

  private groundUnder(pointer: Vector2): Point | null {
    this.raycaster.setFromCamera(pointer, this.camera);
    const hit = this.raycaster.ray.intersectPlane(this.ground, new Vector3());
    return hit ? { x: hit.x, z: hit.z } : null;
  }

  /** The landmark under the pointer wins over the one next to the traveller. */
  private landmarkInReach(): number | null {
    const near = (point: Point, reach: number) => {
      const found = this.obstacles.findIndex((o, i) => i <= this.places.length && Math.hypot(o.x - point.x, o.z - point.z) < reach);
      return found < 0 ? null : found - 1;
    };
    const pointed = this.pointer && this.groundUnder(this.pointer);
    const radius = landmarkRadius(this.theme);
    return (pointed ? near(pointed, radius) : null) ?? near(this.motion, radius + 2.6);
  }

  private setFocus(index: number | null): void {
    if (index === this.focused) return;
    this.focused = index;
    this.options.canvas.style.cursor = index === null ? '' : 'pointer';
    this.options.events.focus(index);
  }

  private moveCamera(blend: number): void {
    const { x, z } = this.motion;
    this.zoom += ((this.paused ? 0.72 : 1) - this.zoom) * blend * 0.5;
    this.look.lerp(new Vector3(x, 1, z - 2), blend);
    const narrow = Math.max(1, 1.15 / Math.max(0.5, this.camera.aspect));
    const distance = 52 * this.zoom * Math.min(1.8, narrow);
    this.camera.position.set(this.look.x, Math.sin(CAMERA_ANGLE) * distance, this.look.z + Math.cos(CAMERA_ANGLE) * distance);
    this.camera.lookAt(this.look);
    this.camera.updateMatrixWorld();
    this.sun.position.set(this.look.x - 22, 40, this.look.z + 16);
    this.sun.target.position.copy(this.look);
  }

  private listen(canvas: HTMLCanvasElement): void {
    const options = { signal: this.listeners.signal };
    const locate = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      return new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
    };
    // Browsers repeat the last position when a scroll closes under a resting mouse. That is not steering.
    let seen = '';
    const position = (event: PointerEvent) => `${event.clientX},${event.clientY}`;
    canvas.addEventListener(
      'pointermove',
      (event) => {
        if (position(event) !== seen) this.pointer = locate(event);
      },
      options,
    );
    for (const type of ['pointermove', 'pointerdown'] as const) {
      window.addEventListener(type, (event) => (seen = position(event)), options);
    }
    canvas.addEventListener(
      'pointerdown',
      (event) => {
        this.pointer = locate(event);
        this.pressedAt = new Vector2(event.clientX, event.clientY);
      },
      options,
    );
    canvas.addEventListener(
      'pointerup',
      (event) => {
        const tapped = this.pressedAt && this.pressedAt.distanceTo(new Vector2(event.clientX, event.clientY)) < TAP_DISTANCE;
        this.pressedAt = null;
        const point = this.groundUnder(locate(event));
        const index =
          point && this.obstacles.slice(0, this.places.length + 1).findIndex((o) => Math.hypot(o.x - point.x, o.z - point.z) < o.radius);
        // A finger leaves the screen, so the traveller finishes the walk to where it was.
        if (event.pointerType !== 'mouse') {
          this.goal = point;
          this.pointer = null;
        }
        if (tapped && !this.paused && index !== null && index >= 0) this.options.events.open(index - 1);
      },
      options,
    );
    const forget = () => {
      this.pointer = null;
      this.pressedAt = null;
    };
    canvas.addEventListener('pointerleave', forget, options);
    canvas.addEventListener('pointercancel', forget, options);
    canvas.addEventListener('webglcontextlost', () => this.options.events.lost(), options);
    canvas.addEventListener('webglcontextrestored', () => this.options.events.restored(), options);
    window.addEventListener(
      'keydown',
      (event) => {
        if (this.paused || !(event.code in KEYS) || event.ctrlKey || event.metaKey || event.altKey) return;
        this.keys.add(event.code);
        this.pointer = null;
        this.goal = null;
        event.preventDefault();
      },
      options,
    );
    window.addEventListener(
      'keyup',
      (event) => {
        // macOS does not report other keys that are released while Command is down.
        if (event.key === 'Meta') this.keys.clear();
        this.keys.delete(event.code);
      },
      options,
    );
    window.addEventListener('blur', () => this.keys.clear(), options);
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.options.canvas;
    if (!clientWidth || !clientHeight) return;
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
  }

  /** Slow computers get fewer pixels first, and then no shadows. */
  private adaptQuality(elapsed: number): void {
    this.slowFrames = elapsed > 0.034 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1);
    if (this.slowFrames < 45) return;
    this.slowFrames = 0;
    if (this.renderer.getPixelRatio() > 1) this.renderer.setPixelRatio(1);
    else this.sun.castShadow = false;
  }

  private applyLight(light: Daylight): void {
    const mood = moodFor(this.theme, light);
    this.sky.copy(mood.sky);
    this.fog.color.copy(mood.sky);
    this.sun.color.copy(mood.sun);
    this.sun.intensity = mood.sunPower;
    this.ambient.color.copy(mood.above);
    this.ambient.groundColor.copy(mood.below);
    this.ambient.intensity = mood.ambient;
    this.unlit.forEach((material) => material.color.copy(mood.shade));

    lampPower.value = light.lamps;
    if (light.lamps > 0) this.night ??= this.addNight();
    if (!this.night) return;
    const { parts, shines, torch } = this.night;
    parts.forEach((part) => (part.visible = light.lamps > 0));
    shines.forEach((shine) => (shine.opacity = light.lamps));
    torch.intensity = 17 * light.lamps;
  }

  /** Lanterns, lights on trees and buoys, fireflies and the lamp of the traveller. */
  private addNight(): NonNullable<World['night']> {
    const { lantern, flies } = this.theme.night;
    const parts: Object3D[] = [this.traveller.lamp];
    const shines: PointsMaterial[] = [];
    const shine = (lamps: Lamp[], size: number, parent: Object3D = this.scene) => {
      const points = halos(lamps, size);
      parent.add(points);
      parts.push(points);
      shines.push(points.material);
    };

    const groups = this.landmarks.map((landmark) => {
      const lanterns = new Sculpt();
      const away = this.theme.water ? 4.9 : 5.5;
      LANTERNS.forEach((angle, i) => lantern(lanterns, { x: Math.cos(angle) * away, z: Math.sin(angle) * away }, i));
      const stand = lanterns.build();
      landmark.add(stand);
      parts.push(stand);
      return lampsIn(landmark);
    });
    shine(groups.flat(), 2.6);
    bakeLamps(this.soil.geometry, groups);
    this.landmarks.forEach((landmark, i) => {
      const nearby = [groups[i]];
      // Moving parts would carry the light away with them.
      const stands = (item: Object3D) => !item.parent?.userData['moving'];
      landmark.traverse((item) => {
        if (item instanceof Mesh && item.material === solidMaterial && stands(item))
          bakeLamps(item.geometry, nearby, item.getWorldPosition(new Vector3()));
      });
    });

    for (const { mesh, lights } of this.scattered) {
      const glow = new InstancedMesh(lights.glowGeometry(), glowMaterial, mesh.count);
      glow.instanceMatrix.copy(mesh.instanceMatrix);
      glow.frustumCulled = false;
      this.scene.add(glow);
      parts.push(glow);
      bakeLamps(mesh.geometry, [lights.lamps]);
      const spots = Array.from({ length: mesh.count }, (_, i) => {
        const at = new Matrix4();
        mesh.getMatrixAt(i, at);
        return lights.lamps.map((lamp) => moved(lamp, at));
      });
      shine(spots.flat(), 1.5);
    }

    if (flies && !this.options.calm) {
      const { points, animate } = swarm(flies, seeded(11));
      this.scene.add(points);
      parts.push(points);
      shines.push(points.material);
      this.animations.push((time) => points.visible && animate(time, this.look));
    }

    const torch = new PointLight('#ffd9a8', 0, 15, 1.6);
    torch.position.set(0, 0.9, 0.8);
    this.traveller.lamp.add(torch);
    shine([{ at: new Vector3(), color: new Color('#ffd9a8'), reach: 0 }], 2.6, this.traveller.lamp);
    return { parts, shines, torch };
  }

  private addLights(): void {
    const { sun } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.05;
    Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 120 });
    this.scene.add(this.ambient, sun, sun.target);
  }

  private addGround(): Mesh {
    const ground = new Mesh(this.terrain.geometry(), solidMaterial);
    ground.receiveShadow = true;
    this.scene.add(ground);
    if (this.theme.water) this.addWater(this.theme.water.color);
    return ground;
  }

  private addWater(color: string): void {
    const size = (this.radius + 60) * 2;
    const steps = Math.min(200, Math.round(size / 1.6));
    const material = new MeshLambertMaterial({ color, transparent: true, opacity: 0.8, flatShading: true });
    const clock = { value: 0 };
    material.onBeforeCompile = (shader) => {
      shader.uniforms['uTime'] = clock;
      shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        transformed.y += sin(position.x * 0.55 + uTime * 1.3) * 0.1 + sin(position.z * 0.7 - uTime * 1.1 + position.x * 0.3) * 0.11;`,
      );
    };
    const sea = new Mesh(new PlaneGeometry(size, size, steps, steps).rotateX(-Math.PI / 2), material);
    sea.receiveShadow = true;
    this.scene.add(sea);
    this.animations.push((time) => (clock.value = time));
    const foam = new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false });
    this.unlit.push(foam);
    [{ x: 0, z: 0 }, ...this.places].forEach((place, i) => {
      const surf = new Mesh(foamRing(i), foam);
      surf.position.set(place.x, 0.24, place.z);
      this.scene.add(surf);
      this.animations.push((time) => surf.scale.setScalar(1.03 + Math.sin(time * 1.1 + i) * 0.03));
    });
  }

  private addLandmark(build: SceneBuilder, place: Point, seed: number): void {
    const body = new Sculpt();
    const moving: { part: Object3D; animate: (part: Object3D, time: number) => void }[] = [];
    build({ body, rand: seeded(seed), moving: (part, animate) => moving.push({ part: part.build(), animate }) });
    const group = body.build();
    moving.forEach(({ part, animate }) => {
      part.userData['moving'] = true;
      group.add(part);
      animate(part, 0);
      this.animations.push((time) => animate(part, time));
    });
    group.position.set(place.x, this.theme.water ? this.theme.hills : 0, place.z);
    this.landmarks.push(group);
    this.scene.add(group);
  }

  private addScatter(rand: Rand): void {
    const reach = this.radius + (this.theme.water ? 28 : 34);
    const taken: Obstacle[] = [];
    for (const item of this.theme.scatter(rand)) {
      const mesh = new InstancedMesh(item.shape, solidMaterial, item.count);
      let placed = 0;
      for (let attempt = 0; attempt < item.count * 6 && placed < item.count; attempt++) {
        const angle = rand() * Math.PI * 2;
        const distance = Math.sqrt(rand()) * reach;
        const spot = { x: Math.cos(angle) * distance, z: Math.sin(angle) * distance };
        const size = between(rand, ...item.size);
        const radius = item.solid * size;
        if (!this.isFree(spot, item.clearance, item.tall)) continue;
        if (radius && taken.some((o) => Math.hypot(o.x - spot.x, o.z - spot.z) < o.radius + radius + 0.8)) continue;
        const y = this.theme.water ? -0.1 : this.terrain.heightAt(spot.x, spot.z) - 0.05;
        mesh.setMatrixAt(
          placed++,
          new Matrix4().compose(
            new Vector3(spot.x, y, spot.z),
            new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), rand() * Math.PI * 2),
            new Vector3(size, size, size),
          ),
        );
        if (radius) taken.push({ ...spot, radius: radius + 0.4 });
      }
      mesh.count = placed;
      mesh.castShadow = item.solid > 0;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      if (item.lights) this.scattered.push({ mesh, lights: item.lights });
    }
    this.obstacles.push(...taken.filter((o) => Math.hypot(o.x, o.z) < this.radius + 3));
  }

  private isFree({ x, z }: Point, clearance: number, tall: boolean): boolean {
    if (this.terrain.distanceToPlace(x, z) < landmarkRadius(this.theme) + clearance * 0.6 + 0.6) return false;
    if (this.terrain.distanceToPath(x, z) < clearance) return false;
    const hides = (p: Point) => Math.abs(p.x - x) < 9 && z > p.z && z - p.z < 16;
    return !(tall && [{ x: 0, z: 0 }, ...this.places].some(hides));
  }

  /** Petals, leaves or snow in a box that follows the camera. */
  private addAir(rand: Rand): void {
    const { colors, count, size, fall, sway } = this.theme.air;
    if (!count || this.options.calm) return;
    const material = new MeshBasicMaterial({ side: 2 });
    this.unlit.push(material);
    const mesh = new InstancedMesh(new PlaneGeometry(size, size * 0.8), material, count);
    const flakes = Array.from({ length: count }, (_, i) => {
      mesh.setColorAt(i, new Color(pick(rand, colors)));
      return { x: rand() * 60, y: rand() * 20, z: rand() * 50, speed: between(rand, 0.7, 1.3) * fall, phase: rand() * 6 };
    });
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    const dummy = new Object3D();
    const wrap = (value: number, size: number) => ((value % size) + size) % size;
    this.animations.push((time) => {
      flakes.forEach((flake, i) => {
        dummy.position.set(
          this.look.x - 30 + wrap(flake.x + Math.sin(time * 0.8 + flake.phase) * sway + time * 0.9 - this.look.x, 60),
          wrap(flake.y - time * flake.speed, 20),
          this.look.z - 25 + wrap(flake.z - this.look.z, 50),
        );
        dummy.rotation.set(time * flake.speed + flake.phase, flake.phase, time * 0.6);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  }
}
