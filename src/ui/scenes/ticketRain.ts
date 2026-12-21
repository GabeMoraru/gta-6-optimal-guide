/* A 3D scene (three.js) for finishing a chapter: torn ticket stubs flutter down through the dark, printed in the
   chapter's ink, with a few silver foil flakes that catch the light. A drag blows a gust through them. Under reduced
   motion it holds a still frame and only moves while a finger drags. The chapter ink comes from the CSS custom property
   `--ink` on the canvas (set by the screen). */
import {
  BoxGeometry,
  Color,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
} from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import type {SceneFactory} from '../../kit/stage/scene.ts';
import {createThreeRenderer} from '../../kit/stage/three.ts';
import {cssColor} from './colors.ts';

const PAPER_COUNT = 120;
const FOIL_COUNT = 36;
const FALL_HEIGHT = 9;
const GUST_DECAY_PER_SECOND = 1.8;

interface Flake {
  x: number;
  y: number;
  z: number;
  fallSpeed: number;
  spin: number;
  wobblePhase: number;
  wobbleSpeed: number;
  tilt: number;
}
const newFlake = (spreadY: boolean): Flake => ({
  x: (Math.random() - 0.5) * 7,
  y: spreadY ? (Math.random() - 0.5) * FALL_HEIGHT : FALL_HEIGHT / 2 + Math.random() * 2,
  z: (Math.random() - 0.5) * 4,
  fallSpeed: 0.5 + Math.random() * 0.7,
  spin: (Math.random() - 0.5) * 3,
  wobblePhase: Math.random() * Math.PI * 2,
  wobbleSpeed: 1.5 + Math.random() * 2,
  tilt: Math.random() * Math.PI,
});

const createTicketRainScene: SceneFactory = (context) => {
  const {renderer, fit, dispose: disposeRenderer} = createThreeRenderer(context);
  const scene = new Scene();
  const environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04);
  scene.environment = environment.texture;
  const camera = new PerspectiveCamera(40, context.width / context.height, 0.1, 50);
  camera.position.set(0, 0, 8);

  const ink = getComputedStyle(context.canvas).getPropertyValue('--ink').trim() || cssColor('--color-accent');
  const paperColors = [new Color(ink), new Color(cssColor('--color-accent')), new Color(ink).multiplyScalar(0.7)];
  // a ticket stub: a thin card, 3:2
  const stubGeometry = new BoxGeometry(0.42, 0.26, 0.012);
  const flakeGeometry = new BoxGeometry(0.16, 0.16, 0.008);
  const paperMaterial = new MeshStandardMaterial({roughness: 0.72, metalness: 0});
  const foilMaterial = new MeshStandardMaterial({color: cssColor('--foil-light'), roughness: 0.25, metalness: 0.95});
  const paper = new InstancedMesh(stubGeometry, paperMaterial, PAPER_COUNT);
  const foil = new InstancedMesh(flakeGeometry, foilMaterial, FOIL_COUNT);
  for (let index = 0; index < PAPER_COUNT; index++) paper.setColorAt(index, paperColors[index % paperColors.length]);
  scene.add(paper, foil);

  const paperFlakes = Array.from({length: PAPER_COUNT}, () => newFlake(true));
  const foilFlakes = Array.from({length: FOIL_COUNT}, () => newFlake(true));
  const placer = new Object3D();
  let gust = 0;
  let lastPointerX: number | null = null;
  let time = 0;

  const place = (mesh: InstancedMesh, flakes: Flake[], seconds: number) => {
    flakes.forEach((flake, index) => {
      flake.y -= flake.fallSpeed * seconds;
      flake.x += gust * seconds * (0.6 + flake.fallSpeed);
      if (flake.y < -FALL_HEIGHT / 2 - 1 || Math.abs(flake.x) > 6) Object.assign(flake, newFlake(false));
      const wobble = Math.sin(time * flake.wobbleSpeed + flake.wobblePhase);
      placer.position.set(flake.x + wobble * 0.25, flake.y, flake.z);
      placer.rotation.set(flake.tilt + wobble * 0.9, time * flake.spin, wobble * 0.5);
      placer.updateMatrix();
      mesh.setMatrixAt(index, placer.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };

  return {
    resize(latest) {
      fit(latest);
      camera.aspect = latest.width / latest.height;
      camera.updateProjectionMatrix();
    },
    pointer(pointer) {
      if (pointer.type === 'down') lastPointerX = pointer.x;
      else if (pointer.type === 'move' && lastPointerX != null) {
        gust = Math.max(-6, Math.min(6, gust + (pointer.x - lastPointerX) * 0.08));
        lastPointerX = pointer.x;
        context.invalidate();
      } else if (pointer.type === 'up') lastPointerX = null;
    },
    frame(_time, delta) {
      const seconds = Math.min(delta, 50) / 1000;
      const moving = !context.reducedMotion || lastPointerX != null || Math.abs(gust) > 0.05;
      if (moving) time += seconds;
      place(paper, paperFlakes, moving ? seconds : 0);
      place(foil, foilFlakes, moving ? seconds : 0);
      gust *= Math.exp(-GUST_DECAY_PER_SECOND * seconds);
      renderer.render(scene, camera);
      return moving;
    },
    dispose() {
      stubGeometry.dispose();
      flakeGeometry.dispose();
      paperMaterial.dispose();
      foilMaterial.dispose();
      paper.dispose();
      foil.dispose();
      environment.dispose();
      disposeRenderer();
    },
  };
};
export default createTicketRainScene;
