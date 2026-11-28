import { useEffect, useMemo, useRef, useState } from "react";
import { AiRenderSection } from "./AiRenderSection";
import { BeforeAfterCompare } from "./BeforeAfterCompare";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { DesignAnalysis, RoomPlan } from "../types/construction.types";
import type { CompassDirection, ElevationStyle } from "../types/constructionEnums";

type ViewId = "front" | "frontLeft" | "frontRight" | "left" | "right" | "rear" | "aerial";
type SideName = "front" | "rear" | "left" | "right";

const VIEWS: [ViewId, string][] = [["frontLeft", "Front-left"], ["front", "Front"], ["frontRight", "Front-right"], ["left", "Left"], ["right", "Right"], ["rear", "Rear"], ["aerial", "Aerial"]];

interface StyleLook { wall: string; accent: string; trim: string; plinth: string; frame: string; door: string; chajja: boolean; fins: boolean; classic: boolean; feature: boolean }
const LOOK: Record<ElevationStyle, StyleLook> = {
  contemporary: { wall: "#EFEAE1", accent: "#3F4650", trim: "#8C6A4A", plinth: "#8D8379", frame: "#232A31", door: "#7A4B2A", chajja: true, fins: false, classic: false, feature: true },
  minimal: { wall: "#F6F5F1", accent: "#D4D7DB", trim: "#9AA0A6", plinth: "#B3B6B9", frame: "#2F343A", door: "#5B5F66", chajja: false, fins: false, classic: false, feature: false },
  classic: { wall: "#F1E1BE", accent: "#B2530A", trim: "#7B4F2B", plinth: "#9B7549", frame: "#5A3A22", door: "#6B3E1E", chajja: false, fins: false, classic: true, feature: false },
  louvred: { wall: "#E4E6E9", accent: "#2F3A46", trim: "#6B7480", plinth: "#80878F", frame: "#1C232A", door: "#3D2F26", chajja: true, fins: true, classic: false, feature: true },
};

const COMPASS_BEARING: Record<CompassDirection, number> = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 };
const WALL_THICKNESS = 0.23;
const CHENNAI_LATITUDE = 13.08;
const SUN_DECLINATION_NOVEMBER_FIRST = -14.5;

/* ------------------------------------------------------------------ procedural textures (metre-scaled) */

const canvasTexture = (draw: (context: CanvasRenderingContext2D, size: number) => void, tileMetres: number, size = 256): THREE.CanvasTexture => {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) draw(context, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / tileMetres, 1 / tileMetres);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};
const speckle = (context: CanvasRenderingContext2D, size: number, count: number, alpha: number) => {
  for (let index = 0; index < count; index += 1) {
    const shade = Math.random() > 0.5 ? 255 : 0;
    context.fillStyle = `rgba(${shade},${shade},${shade},${Math.random() * alpha})`;
    context.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
};
const plasterTexture = (base: string) => canvasTexture((context, size) => { context.fillStyle = base; context.fillRect(0, 0, size, size); speckle(context, size, 2600, 0.12); }, 1.2);
const stoneTexture = (base: string) => canvasTexture((context, size) => {
  context.fillStyle = base; context.fillRect(0, 0, size, size);
  const rows = 4;
  for (let row = 0; row < rows; row += 1) {
    const y = (row * size) / rows;
    context.strokeStyle = "rgba(0,0,0,0.45)"; context.lineWidth = 2;
    context.beginPath(); context.moveTo(0, y); context.lineTo(size, y); context.stroke();
    const offset = row % 2 === 0 ? 0 : size / 4;
    for (let block = 0; block < 2; block += 1) {
      const x = offset + (block * size) / 2;
      context.beginPath(); context.moveTo(x, y); context.lineTo(x, y + size / rows); context.stroke();
      context.fillStyle = `rgba(${Math.random() > 0.5 ? "255,255,255" : "0,0,0"},${0.04 + Math.random() * 0.08})`;
      context.fillRect(x, y, size / 2, size / rows);
    }
  }
  speckle(context, size, 1500, 0.18);
}, 1.0);
const woodTexture = (base: string) => canvasTexture((context, size) => {
  context.fillStyle = base; context.fillRect(0, 0, size, size);
  for (let line = 0; line < 70; line += 1) {
    context.strokeStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.12})`; context.lineWidth = 1 + Math.random() * 2;
    const x = Math.random() * size;
    context.beginPath(); context.moveTo(x, 0); context.bezierCurveTo(x + 6, size / 3, x - 6, (2 * size) / 3, x + 2, size); context.stroke();
  }
}, 1.0);
const grassTexture = () => canvasTexture((context, size) => { context.fillStyle = "#6E9B4A"; context.fillRect(0, 0, size, size); for (let blade = 0; blade < 5000; blade += 1) { context.fillStyle = `rgba(${40 + Math.random() * 40},${90 + Math.random() * 70},${30 + Math.random() * 30},0.55)`; context.fillRect(Math.random() * size, Math.random() * size, 1, 3); } }, 3);
const asphaltTexture = () => canvasTexture((context, size) => { context.fillStyle = "#4A4D52"; context.fillRect(0, 0, size, size); speckle(context, size, 5000, 0.3); }, 3);
const pavingTexture = () => canvasTexture((context, size) => {
  context.fillStyle = "#B9AFA2"; context.fillRect(0, 0, size, size);
  context.strokeStyle = "rgba(0,0,0,0.35)"; context.lineWidth = 2;
  for (let line = 0; line <= 4; line += 1) { const at = (line * size) / 4; context.beginPath(); context.moveTo(0, at); context.lineTo(size, at); context.moveTo(at, 0); context.lineTo(at, size); context.stroke(); }
  speckle(context, size, 1200, 0.15);
}, 1.0);
const skyTexture = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 8; canvas.height = 256;
  const context = canvas.getContext("2d");
  if (context) { const gradient = context.createLinearGradient(0, 0, 0, 256); gradient.addColorStop(0, "#5E9FD6"); gradient.addColorStop(0.6, "#B9DCF2"); gradient.addColorStop(1, "#F2F7FA"); context.fillStyle = gradient; context.fillRect(0, 0, 8, 256); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

const duskTexture = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 8; canvas.height = 256;
  const context = canvas.getContext("2d");
  if (context) { const gradient = context.createLinearGradient(0, 0, 0, 256); gradient.addColorStop(0, "#101A38"); gradient.addColorStop(0.55, "#4B3F73"); gradient.addColorStop(0.85, "#C9708A"); gradient.addColorStop(1, "#F2A56B"); context.fillStyle = gradient; context.fillRect(0, 0, 8, 256); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

/* ------------------------------------------------------------------ sun */

/** Approximate sun for about 1 November at Chennai: returns compass bearing and altitude in degrees. */
const sunPosition = (hour: number): { bearing: number; altitude: number } => {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const hourAngle = radians((hour - 12) * 15);
  const latitude = radians(CHENNAI_LATITUDE);
  const declination = radians(SUN_DECLINATION_NOVEMBER_FIRST);
  const altitude = Math.asin(Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle));
  const fromSouth = Math.atan2(Math.sin(hourAngle), Math.cos(hourAngle) * Math.sin(latitude) - Math.tan(declination) * Math.cos(latitude));
  return { bearing: ((180 + (fromSouth * 180) / Math.PI) % 360 + 360) % 360, altitude: (altitude * 180) / Math.PI };
};

interface Handles { setView: (view: ViewId) => void; setHour: (hour: number) => void; setEvening: (on: boolean) => void; capture: (width: number, height: number) => Promise<Blob | null>; dispose: () => void }

interface RectOpening { u: number; z: number; w: number; h: number }

interface SiteFacts { roadWidthMetres: number; frontFacing: CompassDirection }

const buildScene = (container: HTMLElement, analysis: DesignAnalysis, site: SiteFacts, style: ElevationStyle, initialView: ViewId, initialHour: number, initialEvening: boolean): Handles => {
  const look = LOOK[style];
  const width = container.clientWidth || 900;
  const height = Math.round(width * 0.56);
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "auto";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const sky = skyTexture();
  scene.background = sky;
  scene.fog = new THREE.Fog("#DCEBF5", 70, 220);
  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 400);

  const { plot, footprint } = analysis.envelope;
  const box = { xMin: footprint.xMinMetres, xMax: footprint.xMinMetres + footprint.widthMetres, yMin: footprint.yMinMetres, yMax: footprint.yMinMetres + footprint.depthMetres };
  const levels = analysis.levels;
  const floorLevels = levels.filter((level) => level.kind === "floor" || level.kind === "stilt");
  const terrace = levels.find((level) => level.kind === "terrace")?.elevationMetres ?? 0;
  const parapetTop = levels.find((level) => level.kind === "parapet")?.elevationMetres ?? terrace + 1;
  const plinthTop = floorLevels[0]?.elevationMetres ?? 0;
  const slabDepth = analysis.structure.slab.overallDepthMillimetres / 1000;
  const projection = look.fins || look.chajja ? 0.1 : 0.04;

  const textures: THREE.Texture[] = [sky];
  const track = <T extends THREE.Texture>(texture: T): T => { textures.push(texture); return texture; };
  const standard = (parameters: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(parameters);
  const wallMaterial = standard({ color: "#FFFFFF", map: track(plasterTexture(look.wall)), roughness: 0.95 });
  const slabMaterial = standard({ color: look.accent, roughness: 0.8 });
  const stoneMaterial = standard({ color: "#FFFFFF", map: track(stoneTexture(look.plinth)), roughness: 0.9 });
  const frameMaterial = standard({ color: look.frame, roughness: 0.45, metalness: 0.55 });
  const trimMaterial = standard({ color: look.trim, roughness: 0.8 });
  const glassMaterial = new THREE.MeshPhysicalMaterial({ color: "#8FC3DD", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.5, clearcoat: 1 });
  const doorMaterial = standard({ color: "#FFFFFF", map: track(woodTexture(look.door)), roughness: 0.7 });
  const concreteMaterial = standard({ color: "#A9ADB2", roughness: 0.95 });
  const interiorMaterial = standard({ color: "#E9DFD0", roughness: 1, side: THREE.BackSide, emissive: "#2B2218", emissiveIntensity: 0.9 });
  const hiddenMaterial = new THREE.MeshBasicMaterial({ visible: false });
  const grassMaterial = standard({ color: "#FFFFFF", map: track(grassTexture()), roughness: 1 });
  const pavingMaterial = standard({ color: "#FFFFFF", map: track(pavingTexture()), roughness: 0.95 });
  const asphaltMaterial = standard({ color: "#FFFFFF", map: track(asphaltTexture()), roughness: 1 });
  const featureMaterial = standard({ color: "#FFFFFF", map: track(stoneTexture("#8A7B6C")), roughness: 0.9 });
  const woodSlatMaterial = standard({ color: "#FFFFFF", map: track(woodTexture("#9A6A3F")), roughness: 0.7 });

  const toWorld = (planX: number, elevation: number, planY: number) => new THREE.Vector3(planX, elevation, -planY);
  const addBox = (parent: THREE.Object3D, material: THREE.Material | THREE.Material[], center: THREE.Vector3, size: THREE.Vector3, shadows = true): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), material);
    mesh.position.copy(center);
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  /** A box given by its plan rectangle and elevation range. */
  const planBox = (material: THREE.Material | THREE.Material[], xMin: number, xMax: number, yMin: number, yMax: number, z0: number, z1: number, shadows = true) =>
    addBox(scene, material, toWorld((xMin + xMax) / 2, (z0 + z1) / 2, (yMin + yMax) / 2), new THREE.Vector3(xMax - xMin, z1 - z0, yMax - yMin), shadows);

  const centreX = plot.widthMetres / 2;

  // Ground, lawn, road ------------------------------------------------------------------------------------------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), grassMaterial);
  ground.rotation.x = -Math.PI / 2; ground.position.set(centreX, -0.05, -plot.depthMetres / 2); ground.receiveShadow = true;
  (grassMaterial.map as THREE.Texture).repeat.set(400 / 3, 400 / 3);
  scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(400, site.roadWidthMetres), asphaltMaterial);
  road.rotation.x = -Math.PI / 2; road.position.set(centreX, -0.02, site.roadWidthMetres / 2 + 0.6); road.receiveShadow = true;
  (asphaltMaterial.map as THREE.Texture).repeat.set(400 / 3, site.roadWidthMetres / 3);
  scene.add(road);
  const verge = new THREE.Mesh(new THREE.PlaneGeometry(400, 0.6), pavingMaterial);
  verge.rotation.x = -Math.PI / 2; verge.position.set(centreX, -0.01, 0.3); verge.receiveShadow = true;
  (pavingMaterial.map as THREE.Texture).repeat.set(400, 0.6);
  scene.add(verge);

  // Front door and gate positions --------------------------------------------------------------------------------------
  const frontDoor = analysis.floors.flatMap((floor, floorIndex) => floor.doors.filter((door) => door.side === "front").map((door) => ({ door, floorIndex })))[0];
  const placedGate = analysis.facade.placements.find((placed) => placed.componentId === "gatePillars");
  const gateCentre = placedGate ? box.xMin + placedGate.centreMetres : Math.min(plot.widthMetres - 1.8, Math.max(1.8, frontDoor ? frontDoor.door.centreMetres : plot.widthMetres / 2));
  const drive = new THREE.Mesh(new THREE.PlaneGeometry(3, box.yMin + 0.6), pavingMaterial);
  drive.rotation.x = -Math.PI / 2; drive.position.set(gateCentre, 0.02, -(box.yMin + 0.6) / 2 + 0.6); drive.receiveShadow = true;
  scene.add(drive);

  // Plinth ------------------------------------------------------------------------------------------------------------
  planBox(stoneMaterial, box.xMin - 0.03, box.xMax + 0.03, box.yMin - 0.03, box.yMax + 0.03, 0, plinthTop);

  // Walls, one storey at a time, with real openings ---------------------------------------------------------------------
  const sideTransform = (side: SideName): { position: THREE.Vector3; rotationY: number; outerZ: number; direction: 1 | -1 } => {
    if (side === "front") return { position: new THREE.Vector3(0, 0, -box.yMin - WALL_THICKNESS), rotationY: 0, outerZ: WALL_THICKNESS, direction: 1 };
    if (side === "rear") return { position: new THREE.Vector3(0, 0, -box.yMax), rotationY: 0, outerZ: 0, direction: -1 };
    if (side === "left") return { position: new THREE.Vector3(box.xMin, 0, 0), rotationY: Math.PI / 2, outerZ: 0, direction: -1 };
    return { position: new THREE.Vector3(box.xMax - WALL_THICKNESS, 0, 0), rotationY: Math.PI / 2, outerZ: WALL_THICKNESS, direction: 1 };
  };
  const sideRange = (side: SideName) => (side === "front" || side === "rear" ? { u0: box.xMin, u1: box.xMax } : { u0: box.yMin, u1: box.yMax });
  const touches = (a: number, b: number) => Math.abs(a - b) < 0.02;
  const balconySpan = (room: RoomPlan, side: SideName): { u0: number; u1: number } | null => {
    const { xMinMetres: x, yMinMetres: y, widthMetres: w, depthMetres: d } = room.rectangle;
    if (side === "front" && touches(y, box.yMin)) return { u0: x, u1: x + w };
    if (side === "rear" && touches(y + d, box.yMax)) return { u0: x, u1: x + w };
    if (side === "left" && touches(x, box.xMin)) return { u0: y, u1: y + d };
    if (side === "right" && touches(x + w, box.xMax)) return { u0: y, u1: y + d };
    return null;
  };

  const makeWall = (side: SideName, z0: number, z1: number, holes: RectOpening[], notch: { left: number; right: number; top: number } | null, material: THREE.Material): THREE.Group => {
    const { u0, u1 } = sideRange(side);
    const { position, rotationY } = sideTransform(side);
    const shape = new THREE.Shape();
    shape.moveTo(u0, z0);
    if (notch) { shape.lineTo(notch.left, z0); shape.lineTo(notch.left, notch.top); shape.lineTo(notch.right, notch.top); shape.lineTo(notch.right, z0); }
    shape.lineTo(u1, z0); shape.lineTo(u1, z1); shape.lineTo(u0, z1); shape.closePath();
    for (const hole of holes) {
      const path = new THREE.Path();
      path.moveTo(hole.u, hole.z); path.lineTo(hole.u + hole.w, hole.z); path.lineTo(hole.u + hole.w, hole.z + hole.h); path.lineTo(hole.u, hole.z + hole.h); path.closePath();
      shape.holes.push(path);
    }
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: WALL_THICKNESS, bevelEnabled: false }), material);
    mesh.castShadow = true; mesh.receiveShadow = true;
    const group = new THREE.Group();
    group.position.copy(position); group.rotation.y = rotationY;
    group.add(mesh);
    scene.add(group);
    return group;
  };

  const sides: SideName[] = ["front", "rear", "left", "right"];
  floorLevels.forEach((level, floorIndex) => {
    const base = level.elevationMetres;
    const next = floorLevels[floorIndex + 1]?.elevationMetres ?? terrace;
    const top = next - slabDepth;
    const floor = analysis.floors[floorIndex];

    // Slab edge band
    planBox(slabMaterial, box.xMin - projection, box.xMax + projection, box.yMin - projection, box.yMax + projection, top, next);

    if (level.kind === "stilt") {
      const columnSide = analysis.structure.column.sideMillimetres / 1000;
      for (const position of analysis.structure.grid.positions) planBox(concreteMaterial, position.xMetres - columnSide / 2, position.xMetres + columnSide / 2, position.yMetres - columnSide / 2, position.yMetres + columnSide / 2, base, top);
      return;
    }

    // Rooms behind the openings, so a window shows a room and not the sky.
    for (const room of floor?.rooms ?? []) {
      const { xMinMetres: x, yMinMetres: y, widthMetres: w, depthMetres: d } = room.rectangle;
      const edge = (touchesBoundary: boolean) => (touchesBoundary ? WALL_THICKNESS + 0.01 : 0.03);
      const insets = { xMin: edge(touches(x, box.xMin)), xMax: edge(touches(x + w, box.xMax)), yMin: edge(touches(y, box.yMin)), yMax: edge(touches(y + d, box.yMax)) };
      const materials: THREE.Material[] = [interiorMaterial, interiorMaterial, interiorMaterial, interiorMaterial, interiorMaterial, interiorMaterial];
      if (room.kind === "balcony") {
        // BoxGeometry face order: +x, -x, +y, -y, +z, -z. World +z is the road side (plan y = front).
        if (touches(y, box.yMin)) { materials[4] = hiddenMaterial; insets.yMin = 0.02; }
        if (touches(y + d, box.yMax)) { materials[5] = hiddenMaterial; insets.yMax = 0.02; }
        if (touches(x, box.xMin)) { materials[1] = hiddenMaterial; insets.xMin = 0.02; }
        if (touches(x + w, box.xMax)) { materials[0] = hiddenMaterial; insets.xMax = 0.02; }
      }
      planBox(materials, x + insets.xMin, x + w - insets.xMax, y + insets.yMin, y + d - insets.yMax, base + 0.02, top - 0.02, false);
    }

    for (const side of sides) {
      const holes: RectOpening[] = [];
      for (const window of floor?.windows ?? []) if (window.side === side) holes.push({ u: window.centreMetres - window.widthMetres / 2, z: base + window.sillMetres, w: window.widthMetres, h: window.heightMetres });
      for (const room of floor?.rooms ?? []) {
        if (room.kind !== "balcony") continue;
        const span = balconySpan(room, side);
        if (span) holes.push({ u: span.u0 + 0.1, z: base + 0.12, w: span.u1 - span.u0 - 0.2, h: Math.min(2.4, top - base - 0.35) });
      }
      const doorHere = side === "front" && frontDoor && frontDoor.floorIndex === floorIndex ? frontDoor.door : null;
      const notch = doorHere ? { left: doorHere.centreMetres - doorHere.widthMetres / 2, right: doorHere.centreMetres + doorHere.widthMetres / 2, top: base + doorHere.heightMetres } : null;
      const wall = makeWall(side, base, top, holes, notch, wallMaterial);
      const { outerZ, direction } = sideTransform(side);
      const outward = (offset: number) => outerZ + direction * offset;
      const local = (u: number, z: number, depth: number) => new THREE.Vector3(u, z, depth);

      for (const window of floor?.windows ?? []) {
        if (window.side !== side) continue;
        const wide = window.widthMetres;
        const vent = window.heightMetres < 0.6;
        const left = window.centreMetres - wide / 2;
        const bottom = base + window.sillMetres;
        const frameT = 0.05;
        addBox(wall, glassMaterial, local(window.centreMetres, bottom + window.heightMetres / 2, outward(-0.1)), new THREE.Vector3(wide, window.heightMetres, 0.02), false);
        addBox(wall, frameMaterial, local(window.centreMetres, bottom + frameT / 2, outward(-0.06)), new THREE.Vector3(wide + 0.04, frameT, 0.12));
        addBox(wall, frameMaterial, local(window.centreMetres, bottom + window.heightMetres - frameT / 2, outward(-0.06)), new THREE.Vector3(wide + 0.04, frameT, 0.12));
        addBox(wall, frameMaterial, local(left + frameT / 2, bottom + window.heightMetres / 2, outward(-0.06)), new THREE.Vector3(frameT, window.heightMetres, 0.12));
        addBox(wall, frameMaterial, local(left + wide - frameT / 2, bottom + window.heightMetres / 2, outward(-0.06)), new THREE.Vector3(frameT, window.heightMetres, 0.12));
        if (wide >= 1.0 && !vent) addBox(wall, frameMaterial, local(window.centreMetres, bottom + window.heightMetres / 2, outward(-0.07)), new THREE.Vector3(0.04, window.heightMetres, 0.1));
        if (window.heightMetres >= 1.15) addBox(wall, frameMaterial, local(window.centreMetres, bottom + window.heightMetres - 0.3, outward(-0.07)), new THREE.Vector3(wide, 0.035, 0.1));
        if (vent) for (let slat = 1; slat <= 3; slat += 1) addBox(wall, frameMaterial, local(window.centreMetres, bottom + (slat * window.heightMetres) / 4, outward(0.0)), new THREE.Vector3(wide, 0.02, 0.06), false);
        // sill and lintel
        addBox(wall, trimMaterial, local(window.centreMetres, bottom - 0.025, outward(0.06)), new THREE.Vector3(wide + 0.14, 0.05, 0.16));
        addBox(wall, trimMaterial, local(window.centreMetres, bottom + window.heightMetres + 0.05, outward(0.03)), new THREE.Vector3(wide + 0.2, 0.1, 0.1));
        if (look.chajja) addBox(wall, slabMaterial, local(window.centreMetres, bottom + window.heightMetres + 0.12, outward(0.22)), new THREE.Vector3(wide + 0.4, 0.07, 0.46));
        if (look.classic) {
          const surround = 0.12;
          addBox(wall, wallMaterial, local(left - surround / 2, bottom + window.heightMetres / 2, outward(0.03)), new THREE.Vector3(surround, window.heightMetres + 0.2, 0.07));
          addBox(wall, wallMaterial, local(left + wide + surround / 2, bottom + window.heightMetres / 2, outward(0.03)), new THREE.Vector3(surround, window.heightMetres + 0.2, 0.07));
          addBox(wall, wallMaterial, local(window.centreMetres, bottom + window.heightMetres + 0.2, outward(0.05)), new THREE.Vector3(wide + 0.36, 0.1, 0.1));
        }
        if (look.fins && !vent) {
          const count = Math.max(3, Math.round((wide + 0.6) / 0.14));
          for (let fin = 0; fin < count; fin += 1) addBox(wall, slabMaterial, local(left - 0.3 + ((fin + 0.5) * (wide + 0.6)) / count, bottom + window.heightMetres / 2, outward(0.14)), new THREE.Vector3(0.04, window.heightMetres + 0.5, 0.12));
        }
      }

      for (const room of floor?.rooms ?? []) {
        if (room.kind !== "balcony") continue;
        const span = balconySpan(room, side);
        if (!span) continue;
        const centre = (span.u0 + span.u1) / 2;
        const length = span.u1 - span.u0 - 0.2;
        addBox(wall, new THREE.MeshPhysicalMaterial({ color: "#BFE3F2", transparent: true, opacity: 0.35, roughness: 0.05 }), local(centre, base + 0.12 + 0.52, outward(0.04)), new THREE.Vector3(length, 1.04, 0.02), false);
        addBox(wall, frameMaterial, local(centre, base + 0.12 + 1.06, outward(0.04)), new THREE.Vector3(length, 0.05, 0.06));
        addBox(wall, frameMaterial, local(centre, base + 0.12 + 0.03, outward(0.04)), new THREE.Vector3(length, 0.05, 0.06));
        addBox(wall, frameMaterial, local(span.u0 + 0.1 + 0.025, base + 0.12 + 0.52, outward(0.04)), new THREE.Vector3(0.05, 1.04, 0.06));
        addBox(wall, frameMaterial, local(span.u1 - 0.1 - 0.025, base + 0.12 + 0.52, outward(0.04)), new THREE.Vector3(0.05, 1.04, 0.06));
      }

      if (doorHere) {
        const doorWidth = doorHere.widthMetres;
        const frameT = 0.07;
        addBox(wall, doorMaterial, local(doorHere.centreMetres, base + doorHere.heightMetres / 2, outward(-0.08)), new THREE.Vector3(doorWidth - 0.04, doorHere.heightMetres - 0.02, 0.05));
        addBox(wall, frameMaterial, local(doorHere.centreMetres - doorWidth / 2 + frameT / 2, base + doorHere.heightMetres / 2, outward(-0.05)), new THREE.Vector3(frameT, doorHere.heightMetres, 0.14));
        addBox(wall, frameMaterial, local(doorHere.centreMetres + doorWidth / 2 - frameT / 2, base + doorHere.heightMetres / 2, outward(-0.05)), new THREE.Vector3(frameT, doorHere.heightMetres, 0.14));
        addBox(wall, frameMaterial, local(doorHere.centreMetres, base + doorHere.heightMetres - frameT / 2, outward(-0.05)), new THREE.Vector3(doorWidth, frameT, 0.14));
        const handle = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), new THREE.MeshStandardMaterial({ color: "#D8B25A", metalness: 0.9, roughness: 0.3 }));
        handle.position.copy(local(doorHere.centreMetres + doorWidth / 2 - 0.2, base + 1.0, outward(-0.03)));
        wall.add(handle);
        addBox(wall, slabMaterial, local(doorHere.centreMetres, base + doorHere.heightMetres + 0.12, outward(0.3)), new THREE.Vector3(doorWidth + 0.9, 0.09, 0.62));
        // Entrance steps down to the drive
        const risers = Math.max(1, Math.min(4, Math.round(base / 0.17)));
        for (let step = 0; step < risers; step += 1) addBox(wall, stoneMaterial, local(doorHere.centreMetres, (base * (step + 0.5)) / risers - 0.0, outward(0.2 + (risers - 1 - step) * 0.3)), new THREE.Vector3(doorWidth + 0.7, base / risers + (step === risers - 1 ? 0 : 0), 0.4 + (risers - 1 - step) * 0.0));
        if (look.feature) {
          addBox(wall, featureMaterial, local(doorHere.centreMetres, (base + top) / 2, outward(0.05)), new THREE.Vector3(doorWidth + 1.6, top - base, 0.06));
          addBox(wall, woodSlatMaterial, local(doorHere.centreMetres + doorWidth / 2 + 1.5, (base + top) / 2, outward(0.05)), new THREE.Vector3(0.9, top - base, 0.06));
        }
      }
    }
  });

  // Terrace slab and parapet -----------------------------------------------------------------------------------------
  planBox(slabMaterial, box.xMin - projection, box.xMax + projection, box.yMin - projection, box.yMax + projection, terrace - slabDepth, terrace);
  const parapetThickness = 0.15;
  const parapetHeight = parapetTop - terrace;
  const parapetMaterial = look.classic ? wallMaterial : wallMaterial;
  planBox(parapetMaterial, box.xMin, box.xMax, box.yMin, box.yMin + parapetThickness, terrace, parapetTop);
  planBox(parapetMaterial, box.xMin, box.xMax, box.yMax - parapetThickness, box.yMax, terrace, parapetTop);
  planBox(parapetMaterial, box.xMin, box.xMin + parapetThickness, box.yMin, box.yMax, terrace, parapetTop);
  planBox(parapetMaterial, box.xMax - parapetThickness, box.xMax, box.yMin, box.yMax, terrace, parapetTop);
  planBox(slabMaterial, box.xMin - 0.05, box.xMax + 0.05, box.yMin - 0.05, box.yMin + parapetThickness + 0.05, parapetTop - 0.07, parapetTop);
  planBox(slabMaterial, box.xMin - 0.05, box.xMax + 0.05, box.yMax - parapetThickness - 0.05, box.yMax + 0.05, parapetTop - 0.07, parapetTop);
  planBox(slabMaterial, box.xMin - 0.05, box.xMin + parapetThickness + 0.05, box.yMin, box.yMax, parapetTop - 0.07, parapetTop);
  planBox(slabMaterial, box.xMax - parapetThickness - 0.05, box.xMax + 0.05, box.yMin, box.yMax, parapetTop - 0.07, parapetTop);
  void parapetHeight;
  if (look.classic) planBox(trimMaterial, box.xMin - 0.18, box.xMax + 0.18, box.yMin - 0.18, box.yMax + 0.18, terrace - 0.0, terrace + 0.14);

  // Stair headroom (mumty) above the terrace, from the plan's stair room. 2.4 m is an assumed height.
  const topStair = analysis.floors[analysis.floors.length - 1]?.rooms.find((room) => room.kind === "stair");
  if (topStair) {
    const { xMinMetres: sx, yMinMetres: sy, widthMetres: sw, depthMetres: sd } = topStair.rectangle;
    planBox(wallMaterial, sx, sx + sw, sy, sy + sd, terrace, terrace + 2.4);
    planBox(slabMaterial, sx - 0.1, sx + sw + 0.1, sy - 0.1, sy + sd + 0.1, terrace + 2.4, terrace + 2.5);
  }

  // Compound wall and gate ---------------------------------------------------------------------------------------------
  const compoundMaterial = standard({ color: "#FFFFFF", map: track(plasterTexture("#E7DED0")), roughness: 0.95 });
  const gateHalf = placedGate ? placedGate.widthMetres / 2 : 1.5;
  const gateMetal = placedGate ? standard({ color: placedGate.colour, roughness: 0.5, metalness: placedGate.finish === "woodGate" ? 0 : 0.5 }) : frameMaterial;
  const frontLeftWall = { from: 0, to: gateCentre - gateHalf };
  const frontRightWall = { from: gateCentre + gateHalf, to: plot.widthMetres };
  for (const segment of [frontLeftWall, frontRightWall]) {
    if (segment.to - segment.from < 0.1) continue;
    planBox(compoundMaterial, segment.from, segment.to, -0.1, 0.1, 0, 0.9);
    const bars = Math.floor((segment.to - segment.from) / 0.15);
    const barMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 0.6, 0.025), frameMaterial, bars);
    const matrix = new THREE.Matrix4();
    for (let bar = 0; bar < bars; bar += 1) { matrix.setPosition(segment.from + 0.075 + bar * 0.15, 1.2, 0); barMesh.setMatrixAt(bar, matrix); }
    barMesh.castShadow = true; scene.add(barMesh);
    planBox(frameMaterial, segment.from, segment.to, -0.05, 0.05, 1.5, 1.55);
  }
  for (const postCentre of [gateCentre - gateHalf - 0.08, gateCentre + gateHalf + 0.08]) planBox(compoundMaterial, postCentre - 0.1, postCentre + 0.1, -0.12, 0.12, 0, 1.8);
  for (let leaf = 0; leaf < 2; leaf += 1) {
    const from = gateCentre - gateHalf + leaf * gateHalf;
    planBox(gateMetal, from + 0.02, from + gateHalf - 0.02, -0.03, 0.03, 0.15, 0.2);
    planBox(gateMetal, from + 0.02, from + gateHalf - 0.02, -0.03, 0.03, 1.45, 1.5);
    if (placedGate && placedGate.finish === "woodGate") planBox(gateMetal, from + 0.02, from + gateHalf - 0.02, -0.03, 0.03, 0.15, 1.5);
    else for (let bar = 0; bar < Math.max(3, Math.floor((gateHalf - 0.1) / 0.165)); bar += 1) planBox(gateMetal, from + 0.08 + bar * 0.165 - 0.0125, from + 0.08 + bar * 0.165 + 0.0125, -0.0125, 0.0125, 0.15, 1.5, false);
  }
  planBox(compoundMaterial, 0, 0.2, 0, plot.depthMetres, 0, 1.8);
  planBox(compoundMaterial, plot.widthMetres - 0.2, plot.widthMetres, 0, plot.depthMetres, 0, 1.8);
  planBox(compoundMaterial, 0, plot.widthMetres, plot.depthMetres - 0.2, plot.depthMetres, 0, 1.8);

  // Facade components the client placed (plain shapes: clean, not photoreal) ------------------------------------------------
  const tintedMaterials = new Map<string, THREE.Material>();
  const tinted = (key: string, make: () => THREE.Material): THREE.Material => {
    const existing = tintedMaterials.get(key);
    if (existing) return existing;
    const created = make();
    tintedMaterials.set(key, created);
    return created;
  };
  /** A box on one facade: u along it as seen from outside, d outward from the wall face (negative = inward), z up. */
  const sideBox = (material: THREE.Material, side: SideName, u0: number, u1: number, d0: number, d1: number, z0: number, z1: number, shadows = true) => {
    const lo = Math.min(u0, u1); const hi = Math.max(u0, u1); const near = Math.min(d0, d1); const far = Math.max(d0, d1);
    if (side === "front") planBox(material, box.xMin + lo, box.xMin + hi, box.yMin - far, box.yMin - near, z0, z1, shadows);
    else if (side === "rear") planBox(material, box.xMax - hi, box.xMax - lo, box.yMax + near, box.yMax + far, z0, z1, shadows);
    else if (side === "left") planBox(material, box.xMin - far, box.xMin - near, box.yMax - hi, box.yMax - lo, z0, z1, shadows);
    else planBox(material, box.xMax + near, box.xMax + far, box.yMin + lo, box.yMin + hi, z0, z1, shadows);
  };
  const plantMaterial = standard({ color: "#4F8A4B", roughness: 1 });
  for (const placed of analysis.facade.placements) {
    if (placed.anchor === "ground") continue;
    const { side, leftMetres: left, rightMetres: right, bottomMetres: bottom, topMetres: top, widthMetres: width, projectionMetres: out } = placed;
    const colourKey = `${placed.componentId}:${placed.finish}`;
    if (placed.componentId === "balconyPlanter") {
      const slabTint = tinted(colourKey, () => standard({ color: placed.colour, roughness: 0.75 }));
      sideBox(slabTint, side, left - 0.05, right + 0.05, 0, out, bottom - 0.15, bottom);
      const glass = placed.finish === "whiteGlass";
      if (glass) sideBox(glassMaterial, side, left, right, out - 0.04, out, bottom, top - 0.05, false);
      else {
        sideBox(slabTint, side, left, right, out - 0.06, out, bottom, bottom + 0.4);
        const posts = Math.max(3, Math.round(width / 0.25));
        for (let post = 0; post <= posts; post += 1) { const u = left + (post * width) / posts; sideBox(frameMaterial, side, Math.max(left, u - 0.02), Math.min(right, u + 0.02), out - 0.05, out - 0.01, bottom + 0.4, top - 0.05, false); }
      }
      sideBox(glass ? glassMaterial : frameMaterial, side, left, left + 0.04, 0, out, bottom, top - 0.05, false);
      sideBox(glass ? glassMaterial : frameMaterial, side, right - 0.04, right, 0, out, bottom, top - 0.05, false);
      sideBox(frameMaterial, side, left, right, out - 0.06, out, top - 0.05, top);
      sideBox(tinted("planter", () => standard({ color: "#7B5E45", roughness: 0.9 })), side, left + 0.1, right - 0.1, out - 0.42, out - 0.1, bottom, bottom + 0.34);
      sideBox(plantMaterial, side, left + 0.14, right - 0.14, out - 0.38, out - 0.14, bottom + 0.34, bottom + 0.58);
    } else if (placed.componentId === "featureWall") {
      sideBox(tinted(colourKey, () => standard({ color: "#FFFFFF", map: track(stoneTexture(placed.colour)), roughness: 0.9 })), side, left, right, 0, out, bottom, top);
    } else if (placed.componentId === "woodSlatPanel") {
      const slatMaterial = tinted(colourKey, () => standard({ color: "#FFFFFF", map: track(woodTexture(placed.colour)), roughness: 0.7 }));
      sideBox(tinted("slatBack", () => standard({ color: "#2B2218", roughness: 1 })), side, left, right, 0, 0.02, bottom, top, false);
      const count = Math.max(4, Math.round(width / 0.09));
      for (let slat = 0; slat < count; slat += 1) sideBox(slatMaterial, side, left + (slat * width) / count + 0.01, left + ((slat + 1) * width) / count - 0.01, 0.02, out, bottom, top);
    } else if (placed.componentId === "louvreScreen") {
      const finMaterial = tinted(colourKey, () => standard({ color: placed.colour, roughness: 0.5, metalness: 0.3 }));
      const count = Math.max(5, Math.round(width / 0.12));
      for (let fin = 0; fin < count; fin += 1) sideBox(finMaterial, side, left + ((fin + 0.5) * width) / count - 0.02, left + ((fin + 0.5) * width) / count + 0.02, 0.02, out, bottom, top);
    } else if (placed.componentId === "parapetBand") {
      const bandMaterial = tinted(colourKey, () => standard({ color: placed.colour, roughness: 0.8 }));
      if (placed.finish === "whiteJaali") {
        const count = Math.floor(width / 0.2);
        sideBox(bandMaterial, side, left, right, 0, 0.04, bottom, bottom + 0.06);
        sideBox(bandMaterial, side, left, right, 0, 0.04, top - 0.06, top);
        for (let bar = 0; bar <= count; bar += 1) sideBox(bandMaterial, side, left + bar * 0.2, Math.min(right, left + bar * 0.2 + 0.1), 0, out, bottom, top);
      } else sideBox(bandMaterial, side, left, right, 0, out, bottom, top);
    } else if (placed.componentId === "pergola") {
      const pergolaMaterial = tinted(colourKey, () => standard({ color: placed.colour, roughness: 0.55, metalness: 0.4 }));
      const depth = 2;
      for (const u of [left + 0.06, right - 0.06]) for (const d of [-0.6, -0.6 - depth]) sideBox(pergolaMaterial, side, u - 0.06, u + 0.06, d - 0.06, d + 0.06, bottom, top);
      for (const d of [-0.6, -0.6 - depth]) sideBox(pergolaMaterial, side, left - 0.1, right + 0.1, d - 0.09, d + 0.09, top - 0.18, top);
      const rafters = Math.max(5, Math.round(width / 0.35));
      for (let rafter = 0; rafter < rafters; rafter += 1) {
        const u = left - 0.1 + ((rafter + 0.5) * (width + 0.2)) / rafters;
        sideBox(pergolaMaterial, side, u - 0.03, u + 0.03, -0.6 - depth - 0.2, -0.4, top, top + 0.1);
      }
    } else if (placed.componentId === "entranceCanopy" || placed.componentId === "chajjaBand") {
      sideBox(tinted(colourKey, () => standard({ color: placed.colour, roughness: 0.7 })), side, left - 0.08, right + 0.08, 0, out, bottom, top);
    } else if (placed.componentId === "porticoColumns") {
      const columnMaterial = tinted(colourKey, () => standard({ color: placed.colour, roughness: 0.75 }));
      for (const [from, to] of [[left, left + 0.3], [right - 0.3, right]]) sideBox(columnMaterial, side, from, to, out - 0.3, out, bottom, top - 0.2);
      sideBox(columnMaterial, side, left - 0.15, right + 0.15, 0, out + 0.1, top - 0.2, top);
    } else if (placed.componentId === "greenWall") {
      sideBox(tinted("greenBase", () => standard({ color: "#23402A", roughness: 1 })), side, left, right, 0, 0.05, bottom, top, false);
      const columns = Math.max(3, Math.round(width / 0.22));
      const rows = Math.max(3, Math.round((top - bottom) / 0.22));
      const leaf = tinted(colourKey, () => standard({ color: placed.colour, roughness: 1 }));
      for (let cell = 0; cell < columns * rows; cell += 1) {
        const column = cell % columns; const row = Math.floor(cell / columns);
        const wobble = Math.sin(cell * 12.9898) * 0.5 + 0.5;
        const u = left + ((column + 0.5) * width) / columns; const z = bottom + ((row + 0.5) * (top - bottom)) / rows;
        sideBox(leaf, side, u - 0.1, u + 0.1, 0.05, out * (0.6 + wobble * 0.4), z - 0.1, z + 0.1, false);
      }
    } else if (placed.componentId === "nameSign") {
      const dark = placed.finish === "brassOnDark";
      sideBox(tinted(`signPanel:${dark}`, () => standard({ color: dark ? "#2B2E33" : "#8A8F94", roughness: 0.6 })), side, left, right, 0, out, bottom, top);
      sideBox(tinted(`signLight:${placed.finish}`, () => standard({ color: placed.colour, emissive: placed.colour, emissiveIntensity: 0.55, roughness: 0.4 })), side, left + 0.12, right - 0.12, out, out + 0.01, bottom + 0.12, top - 0.12, false);
    }
  }

  // Trees in the free setback corners -----------------------------------------------------------------------------------
  const trunkMaterial = standard({ color: "#6B4A2B", roughness: 1 });
  const leafMaterial = standard({ color: "#4F8A3C", roughness: 0.9, flatShading: true });
  const plant = (planX: number, planY: number, scale: number) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * scale, 0.14 * scale, 2.0 * scale, 8), trunkMaterial);
    trunk.position.copy(toWorld(planX, 1.0 * scale, planY)); trunk.castShadow = true; scene.add(trunk);
    const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0 * scale, 1), leafMaterial);
    canopy.position.copy(toWorld(planX, 2.7 * scale, planY)); canopy.scale.y = 1.15; canopy.castShadow = true; scene.add(canopy);
  };
  if (box.xMin >= 1.8) plant(0.95, box.yMin * 0.55, 1.0);
  if (plot.widthMetres - box.xMax >= 1.8) plant(plot.widthMetres - 0.95, box.yMin * 0.55, 1.0);
  if (plot.depthMetres - box.yMax >= 1.8) plant(plot.widthMetres * 0.7, plot.depthMetres - 0.95, 1.1);

  // Light --------------------------------------------------------------------------------------------------------------
  const hemisphere = new THREE.HemisphereLight("#CFE6F7", "#8AA070", 0.9);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight("#FFF1D6", 3.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const reachShadow = Math.max(plot.widthMetres, plot.depthMetres) * 1.2 + 10;
  Object.assign(sun.shadow.camera, { left: -reachShadow, right: reachShadow, top: reachShadow, bottom: -reachShadow, near: 1, far: 220 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  const target = new THREE.Object3D();
  target.position.set(centreX, 0, -plot.depthMetres / 2);
  scene.add(target, sun);
  sun.target = target;

  const frontBearing = COMPASS_BEARING[site.frontFacing];
  const rerender = () => renderer.render(scene, camera);
  let daySunIntensity = 2;
  const setHour = (hour: number) => {
    const { bearing, altitude } = sunPosition(hour);
    const relative = ((bearing - frontBearing) * Math.PI) / 180; // clockwise from the front-facing direction
    const altitudeRadians = (Math.max(altitude, 6) * Math.PI) / 180;
    const horizontal = Math.cos(altitudeRadians) * 120;
    sun.position.set(target.position.x - Math.sin(relative) * horizontal, Math.sin(altitudeRadians) * 120, target.position.z + Math.cos(relative) * horizontal);
    daySunIntensity = altitude < 6 ? 0.4 : 1.2 + Math.min(altitude, 60) / 30;
    if (!evening) sun.intensity = daySunIntensity;
    rerender();
  };

  // Evening: dusk sky, lit rooms, warm lamps at the door and gate, glowing name panel.
  const dusk = duskTexture();
  textures.push(dusk);
  const lamps: THREE.PointLight[] = [];
  const lampSpots: THREE.Vector3[] = [toWorld(gateCentre - gateHalf - 0.08, 2.0, 0.6), toWorld(gateCentre + gateHalf + 0.08, 2.0, 0.6)];
  if (frontDoor) lampSpots.push(toWorld(frontDoor.door.centreMetres, 2.7, box.yMin - 0.7));
  for (const spot of lampSpots) { const lamp = new THREE.PointLight("#FFC27A", 0, 9, 1.6); lamp.position.copy(spot); lamp.visible = false; scene.add(lamp); lamps.push(lamp); }
  let evening = false;
  const setEvening = (on: boolean) => {
    evening = on;
    scene.background = on ? dusk : sky;
    (scene.fog as THREE.Fog).color.set(on ? "#3A3552" : "#DCEBF5");
    hemisphere.color.set(on ? "#4A5A8C" : "#CFE6F7"); hemisphere.groundColor.set(on ? "#1E2230" : "#8AA070"); hemisphere.intensity = on ? 0.45 : 0.9;
    sun.color.set(on ? "#FF9A5C" : "#FFF1D6"); sun.intensity = on ? 0.35 : daySunIntensity;
    interiorMaterial.emissive.set(on ? "#FFB45E" : "#2B2218"); interiorMaterial.emissiveIntensity = on ? 1.5 : 0.9;
    glassMaterial.opacity = on ? 0.3 : 0.5;
    renderer.toneMappingExposure = on ? 0.95 : 1.05;
    for (const lamp of lamps) { lamp.visible = on; lamp.intensity = on ? 9 : 0; }
    for (const [key, material] of tintedMaterials) if (key.startsWith("signLight:")) (material as THREE.MeshStandardMaterial).emissiveIntensity = on ? 2.4 : 0.55;
    rerender();
  };

  // Camera -------------------------------------------------------------------------------------------------------------
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = false;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  const buildingCentre = new THREE.Vector3((box.xMin + box.xMax) / 2, parapetTop * 0.45, -(box.yMin + box.yMax) / 2);
  const reach = Math.max(footprint.widthMetres * 1.25, parapetTop * 2.1, footprint.depthMetres * 1.1) + 4;
  const setView = (view: ViewId) => {
    const angles: Record<ViewId, number> = { front: 0, frontLeft: 32, frontRight: -32, left: 90, right: -90, rear: 180, aerial: 38 };
    const angle = (angles[view] * Math.PI) / 180;
    const distance = view === "aerial" ? reach * 1.25 : reach;
    const eye = view === "aerial" ? parapetTop * 1.9 : view === "left" || view === "right" || view === "rear" ? 1.7 : Math.min(2.2, parapetTop * 0.25);
    camera.position.set(buildingCentre.x - Math.sin(angle) * distance, eye, buildingCentre.z + Math.cos(angle) * distance);
    controls.target.copy(buildingCentre);
    controls.update();
    rerender();
  };
  controls.addEventListener("change", rerender);
  setView(initialView);
  setHour(initialHour);
  if (initialEvening) setEvening(true);

  const capture = async (captureWidth: number, captureHeight: number): Promise<Blob | null> => {
    const previousRatio = renderer.getPixelRatio();
    const previous = renderer.getSize(new THREE.Vector2());
    renderer.setPixelRatio(1);
    renderer.setSize(captureWidth, captureHeight, false);
    camera.aspect = captureWidth / captureHeight;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    const blob = await new Promise<Blob | null>((resolve) => renderer.domElement.toBlob(resolve, "image/png"));
    renderer.setPixelRatio(previousRatio);
    renderer.setSize(previous.x, previous.y);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "auto";
    camera.aspect = previous.x / previous.y;
    camera.updateProjectionMatrix();
    rerender();
    return blob;
  };

  const dispose = () => {
    controls.dispose();
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.InstancedMesh) {
        object.geometry.dispose();
        const material = object.material;
        (Array.isArray(material) ? material : [material]).forEach((entry) => entry.dispose());
      }
    });
    textures.forEach((texture) => texture.dispose());
    renderer.dispose();
    renderer.domElement.remove();
  };
  return { setView, setHour, setEvening, capture, dispose };
};

/* ------------------------------------------------------------------ the page section */

const hourLabel = (hour: number): string => {
  const whole = Math.floor(hour);
  const minutes = Math.round((hour - whole) * 60);
  const suffix = whole >= 12 ? "pm" : "am";
  return `${((whole + 11) % 12) + 1}:${String(minutes).padStart(2, "0")} ${suffix}`;
};

const save = (blob: Blob, fileName: string) => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 2000);
};

const STYLE_WORDS: Record<ElevationStyle, string> = {
  contemporary: "contemporary Indian residence: off-white textured plaster, charcoal slab fascia bands, projecting concrete chajjas over every window, stone-clad feature wall and timber slat panel at the entrance, flat roof with slim parapet",
  minimal: "minimalist residence: smooth white plaster, flush thin black window frames, no chajjas, plain flat roof with a slim parapet, a single stone plinth",
  classic: "classical South Indian residence: cream plaster, terracotta-brown trim, window surrounds with lintel cornice, corner quoins, a cornice at the terrace and a baluster parapet",
  louvred: "modern louvred residence: light grey plaster, vertical dark aluminium louvre fins in front of every window, projecting chajjas, flat roof",
};

/** Realistic in-browser render from the same numbers as the plan, plus a ready prompt for an AI photo render. */
export const RealisticRender = ({ analysis, style, designName, site, organizationId, designId }: { analysis: DesignAnalysis; style: ElevationStyle; designName: string; site: SiteFacts; organizationId: string; designId: string | null }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const handles = useRef<Handles | null>(null);
  const [view, setView] = useState<ViewId>("frontLeft");
  const [hour, setHour] = useState(15.5);
  const [evening, setEvening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [beforeUrl, setBeforeUrl] = useState<string | null>(null);
  const [afterUrl, setAfterUrl] = useState<string | null>(null);
  const [compareMessage, setCompareMessage] = useState("");
  const viewReference = useRef(view);
  const hourReference = useRef(hour);
  viewReference.current = view;
  hourReference.current = hour;
  const eveningReference = useRef(evening);
  eveningReference.current = evening;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    handles.current = buildScene(container, analysis, site, style, viewReference.current, hourReference.current, eveningReference.current);
    return () => { handles.current?.dispose(); handles.current = null; };
  }, [analysis, style, site.roadWidthMetres, site.frontFacing]);
  useEffect(() => { handles.current?.setView(view); }, [view]);
  useEffect(() => { handles.current?.setHour(hour); }, [hour]);
  useEffect(() => { handles.current?.setEvening(evening); }, [evening]);

  const baseName = designName.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "building";
  const download = async (width: number, height: number, suffix: string) => {
    if (!handles.current) return;
    setBusy(true);
    try {
      const blob = await handles.current.capture(width, height);
      if (blob) save(blob, `${baseName}-${view}-${suffix}.png`);
    } finally { setBusy(false); }
  };

  const prompt = useMemo(() => {
    const windowCounts = (["front", "rear", "left", "right"] as const).map((side) => `${side}: ${analysis.floors.reduce((total, floor) => total + floor.windows.filter((window) => window.side === side).length, 0)}`).join(", ");
    const { plot } = analysis.envelope;
    return [
      `Photorealistic architectural exterior photograph of a ${analysis.summary.floorsLabel} ${STYLE_WORDS[style]}, in Tamil Nadu, India.`,
      `Use the attached image as the exact guide: keep the building massing, the number of floors (${analysis.summary.storeys}), the building height (${analysis.summary.buildingHeightMetres.toFixed(1)} m), every window and door position, and the camera angle unchanged. Do not add or remove windows, floors or balconies. Window counts per facade: ${windowCounts}.`,
      `Site: ${plot.widthMetres} m by ${plot.depthMetres} m plot with a ${site.roadWidthMetres} m tarred road in front, compound wall with an iron gate, paved driveway, a few neem or coconut trees.`,
      ...(analysis.facade.placements.length > 0 ? [`Facade features to keep exactly where they are: ${analysis.facade.placements.map((placed) => `${placed.label.toLowerCase()} (${placed.finishLabel.toLowerCase()}) on the ${placed.side}${placed.anchor === "storey" ? `, floor ${placed.level}` : ""}`).join("; ")}.`] : []),
      "Lighting: clear afternoon sun, soft natural shadows, realistic materials with fine plaster texture, glass reflections, 35 mm lens, eye-level, high detail, no people, no text, no watermark.",
    ].join("\n");
  }, [analysis, style]);
  const replaceUrl = (setter: (url: string | null) => void, current: string | null, next: string | null) => { if (current) URL.revokeObjectURL(current); setter(next); };
  const useAsBefore = async () => {
    if (!handles.current) return;
    setBusy(true);
    try {
      const blob = await handles.current.capture(1280, 720);
      if (blob) replaceUrl(setBeforeUrl, beforeUrl, URL.createObjectURL(blob));
    } finally { setBusy(false); }
  };
  const chooseAfter = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setCompareMessage("Please choose a picture file (PNG or JPG)."); return; }
    if (file.size > 15 * 1024 * 1024) { setCompareMessage("That picture is larger than 15 MB. Please use a smaller one."); return; }
    setCompareMessage("");
    replaceUrl(setAfterUrl, afterUrl, URL.createObjectURL(file));
  };
  // Only when the tab closes: a changing-value cleanup here would revoke the picture still on screen.
  const liveUrls = useRef<{ before: string | null; after: string | null }>({ before: null, after: null });
  liveUrls.current = { before: beforeUrl, after: afterUrl };
  useEffect(() => () => { if (liveUrls.current.before) URL.revokeObjectURL(liveUrls.current.before); if (liveUrls.current.after) URL.revokeObjectURL(liveUrls.current.after); }, []);
  const copyPrompt = async () => {
    try { await navigator.clipboard.writeText(prompt); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { setCopied(false); }
  };

  const chip = (active: boolean) => `rounded-lg px-3 py-1.5 text-sm font-bold ${active ? "bg-teal-700 text-white" : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-100"}`;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Camera">
          {VIEWS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)} className={chip(view === id)}>{label}</button>)}
        </div>
      </div>
      <div ref={containerRef} className="w-full overflow-hidden rounded-xl border border-gray-200 bg-sky-100" aria-label="Realistic render of the building" />
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-3">
        <label className="flex flex-1 items-center gap-3 text-sm font-bold text-gray-700" style={{ minWidth: 240 }}>
          Sun
          <input type="range" min={7} max={17.5} step={0.25} value={hour} onChange={(event) => setHour(Number(event.target.value))} className="flex-1" aria-label="Time of day" />
          <span className="w-20 text-right tabular-nums">{evening ? "Evening" : hourLabel(hour)}</span>
        </label>
        <button type="button" onClick={() => setEvening((current) => !current)} aria-pressed={evening} data-evening className={chip(evening)}>{evening ? "Evening lights on" : "Evening view"}</button>
        <button type="button" disabled={busy} onClick={() => download(1920, 1080, "render")} className={chip(false)}>{busy ? "Rendering…" : "Download PNG (1920×1080)"}</button>
        <button type="button" disabled={busy} onClick={() => download(3840, 2160, "render-4k")} className={chip(false)}>Download 4K</button>
      </div>
      <p className="text-[11px] text-text-soft">Drag to turn, scroll to zoom. Built from the same plan numbers as the drawings, so openings, levels and balconies agree. Sun path is approximate for Chennai around 1 November and follows the plot's front direction. Finishes and landscaping are indicative.</p>

      <AiRenderSection organizationId={organizationId} designId={designId} designName={designName} viewLabel={VIEWS.find(([id]) => id === view)?.[1] ?? view} prompt={prompt} capture={() => (handles.current ? handles.current.capture(1280, 720) : Promise.resolve(null))} />

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
        <h3 className="text-sm font-extrabold text-amber-900">Photo-style AI render by hand (without a connected service)</h3>
        <p className="mt-1 text-xs text-amber-900">
          If no AI service is connected on the server, you can do it by hand: download the 1920×1080 image above, give it to an image-to-image tool together with the prompt below, and check the result against the elevations. AI images can change window counts or proportions, so never use them as drawings.
        </p>
        <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-lg bg-white p-2 text-[11px] text-gray-800">{prompt}</pre>
        <button type="button" onClick={copyPrompt} className={`${chip(false)} mt-2`}>{copied ? "Copied" : "Copy prompt"}</button>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-3">
        <h3 className="text-sm font-extrabold text-gray-900">Compare with your photo-style image</h3>
        <p className="mt-1 text-xs text-gray-600">Use the current view as the studio picture, then add the image you made with the prompt above. Slide to check that floors, windows, doors and balconies still match the plan. Pictures stay in this browser tab and are not saved.</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" disabled={busy} onClick={useAsBefore} className={chip(false)}>Use this view as “studio render”</button>
          <label className={`${chip(false)} cursor-pointer`}>
            Add photo-style image
            <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => { chooseAfter(event.target.files?.[0]); event.target.value = ""; }} />
          </label>
        </div>
        {compareMessage && <p role="alert" className="mt-1 text-xs text-red-700">{compareMessage}</p>}
        {beforeUrl && afterUrl ? (
          <div className="mt-2">
            <BeforeAfterCompare beforeUrl={beforeUrl} afterUrl={afterUrl} />
            <p className="mt-1 text-[11px] text-text-soft">An AI image is a picture, not a drawing. It can add or move windows and change floor heights. The plan, elevations and rule check remain the record. Show the client both with this note.</p>
          </div>
        ) : <p className="mt-2 text-xs text-text-soft">{!beforeUrl && !afterUrl ? "Add both pictures to see the slider." : !beforeUrl ? "Now choose the studio render." : "Now add the photo-style image."}</p>}
      </div>
    </div>
  );
};
