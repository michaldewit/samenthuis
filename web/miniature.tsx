import { useContext, useEffect, useRef, useState } from "react";
import * as T from "three";
import { facadePaint, interiorID, interiors, Neighbourhood } from "./facade";
import { tasksInRoom } from "./roomTasks";
import { Street } from "./Street";
import "./miniature.css";

const rooms = ["Woonkamer", "Keuken", "Badkamer", "Slaapkamer"];
const corners = [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]];
type Task = Parameters<typeof tasksInRoom>[0][number] & { day: string };

export default function Miniature({ tasks, today, enter, cloud }: {
  tasks: readonly Task[]; today: string; enter: (room: string) => void; cloud?: string;
}) {
  const home = useContext(Neighbourhood);
  const [inside, showInside] = useState(false);
  const [failed, fail] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const change = useRef<(inside: boolean) => void>(() => {});
  const selectRoom = useRef(enter);
  selectRoom.current = enter;
  const open = useRef(inside);
  open.current = inside;

  useEffect(() => {
    const node = host.current;
    if (!node || failed) return;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      fail(true);
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    node.append(renderer.domElement);
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-5, 5, 4, -4, .1, 80);
    camera.position.set(9, 9, 13);
    camera.lookAt(0, .8, 0);
    scene.add(new T.HemisphereLight(0xfff6e7, 0xa0bab2, 2.1));
    const sun = new T.DirectionalLight(0xffedcf, 2);
    sun.position.set(-4, 9, 7);
    scene.add(sun);
    const facade = facadePaint(home?.facade);
    const palette = interiors[interiorID(home?.facade)];
    const shell = new T.Group();
    const cutaway = new T.Group();
    scene.add(shell, cutaway);
    const cube = new T.BoxGeometry();
    const materials = new Map<string, T.MeshStandardMaterial>();
    function material(color: string) {
      const existing = materials.get(color);
      if (existing) return existing;
      const created = new T.MeshStandardMaterial({ color, roughness: .9 });
      materials.set(color, created);
      return created;
    }
    function box(parent: T.Group, color: string, x: number, y: number, z: number, w: number, h: number, d: number) {
      const mesh = new T.Mesh(cube, material(color));
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, d);
      parent.add(mesh);
      return mesh;
    }
    box(shell, "#709a68", 0, -.2, 0, 9, .4, 7);
    box(shell, facade.front, 0, 1.4, 0, 5.6, 2.8, 4);
    for (const side of [-1, 1]) {
      const roof = box(shell, "#994b3b", 0, 3.15, side * 1.05, 6, .18, 2.65);
      roof.rotation.x = side * .34;
    }
    box(shell, facade.door ?? "#1d3965", 0, .65, 2.03, .75, 1.3, .12);
    for (const x of [-1.65, 1.65]) {
      box(shell, "#fff2d5", x, 1.55, 2.04, 1.05, 1, .14);
      box(shell, "#789baf", x, 1.55, 2.14, .85, .8, .05);
      box(shell, "#dbc09d", x, 1.55, 2.18, .07, .85, .04);
    }
    corners.forEach(([x, z], i) => {
      const group = new T.Group();
      cutaway.add(group);
      box(group, palette.floor, x, -.08, z, 3.9, .35, 2.9);
      box(group, palette.wall, x, .65, z - 1.38, 3.9, 1.45, .15);
      box(group, palette.wall, x - 1.87, .65, z, .15, 1.45, 2.85);
      box(group, palette.deep, x, .35, z - .83, i===1 ? 2.65 : 1.95, .7, .65);
      box(group, palette.fabric, x, .75, z - .83, i===1 ? 2.72 : 2.04, .16, .73);
      box(group, palette.accent, x + .32, .12, z + .43, 1.65, .055, .88);
      group.userData.room = rooms[i];
    });

    const pointer = new T.Vector2();
    const ray = new T.Raycaster();
    const tap = (event: MouseEvent) => {
      if (!open.current) { showInside(true); return; }
      const rect = node.getBoundingClientRect();
      pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObjects(cutaway.children, true)[0]?.object.parent;
      if (typeof hit?.userData.room === "string") selectRoom.current(hit.userData.room);
    };
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let onScreen = true;
    let frame = 0;
    let zoom = 1;
    function draw() {
      if (onScreen && !document.hidden) renderer.render(scene, camera);
    }
    change.current = (active) => {
      cancelAnimationFrame(frame);
      shell.visible = !active;
      cutaway.visible = active;
      const from = zoom, to = active ? 1 : .85;
      const started = performance.now();
      function advance(now: number) {
        const fraction = motion.matches || !onScreen || document.hidden ? 1 : Math.min(1, (now - started) / 400);
        zoom = from + (to - from) * (1 - (1 - fraction) ** 3);
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
        draw();
        if (fraction < 1) frame = requestAnimationFrame(advance);
      }
      advance(started);
    };
    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = node;
      if (!w || !h) return;
      camera.left = -4.5 * w / h;
      camera.right = -camera.left;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      draw();
    });
    const intersection = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      draw();
    });
    const lost = (event: Event) => { event.preventDefault(); fail(true); };
    node.addEventListener("click", tap);
    renderer.domElement.addEventListener("webglcontextlost", lost);
    document.addEventListener("visibilitychange", draw);
    resize.observe(node);
    intersection.observe(node);
    change.current(open.current);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      node.removeEventListener("click", tap);
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      document.removeEventListener("visibilitychange", draw);
      change.current = () => {};
      cube.dispose();
      materials.forEach(value => value.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [home?.facade, failed]);
  useEffect(() => change.current(inside), [inside]);

  return <div className="miniature">
    {failed ? <div className="miniatureCanvas miniatureFallback"><Street cloud={cloud}/></div> :
      <div className="miniatureCanvas" data-weather={!inside ? cloud : undefined} ref={host} aria-hidden="true" data-view={inside ? "inside" : "outside"}/>}
    <button className="primary full" onClick={() => showInside(!inside)}>{inside ? "Naar buiten" : "Bekijk de kamers"}</button>
    {inside && <ul>{rooms.map(room => {
      const relevant = tasksInRoom(tasks, room);
      const done = relevant.filter(t => t.status === "done" && t.day === today).length;
      const remaining = relevant.filter(t => t.status === "open" || t.status === "review").length;
      return <li key={room}><button className="option" onClick={() => enter(room)}>
        <strong>{room}</strong><small>{done} klaar vandaag · {remaining} open</small>
      </button></li>;
    })}</ul>}
  </div>;
}
