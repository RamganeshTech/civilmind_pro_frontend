import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { DesignAnalysis } from "../types/construction.types";

/** The building in 3D: slabs, columns and walls from the same numbers as the plan. Drag to turn, scroll to zoom. */
export const Massing3D = ({ analysis }: { analysis: DesignAnalysis }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const width = container.clientWidth || 640;
    const height = 420;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#EEF2F7");
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 500);
    const { plot, footprint } = analysis.envelope;
    const centre = new THREE.Vector3(plot.widthMetres / 2, 0, -plot.depthMetres / 2);
    const reach = Math.max(plot.widthMetres, plot.depthMetres) * 1.6;
    camera.position.set(centre.x + reach * 0.6, reach * 0.8, centre.z + reach);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(centre).setY(analysis.summary.buildingHeightMetres / 2);
    controls.update();
    scene.add(new THREE.HemisphereLight("#ffffff", "#9aa5b1", 1.1));
    const sun = new THREE.DirectionalLight("#ffffff", 1.4);
    sun.position.set(plot.widthMetres, 40, 20);
    scene.add(sun);

    // Plan x → world x; plan y (from the road) → world -z, so the road is toward the viewer.
    const place = (mesh: THREE.Mesh, xMin: number, yMin: number, zMin: number, sizeX: number, sizeY: number, sizeZ: number) => {
      mesh.position.set(xMin + sizeX / 2, zMin + sizeZ / 2, -(yMin + sizeY / 2));
      scene.add(mesh);
    };
    const box = (color: string, opacity = 1) => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color, transparent: opacity < 1, opacity }));
    const sized = (mesh: THREE.Mesh, sizeX: number, sizeY: number, sizeZ: number) => { mesh.geometry.dispose(); mesh.geometry = new THREE.BoxGeometry(sizeX, sizeZ, sizeY); return mesh; };

    const ground = sized(box("#C9D6B5"), plot.widthMetres + 4, plot.depthMetres + 4, 0.1);
    place(ground, -2, -2, -0.1, plot.widthMetres + 4, plot.depthMetres + 4, 0.1);
    const floorLevels = analysis.levels.filter((level) => level.kind === "floor" || level.kind === "stilt");
    const terrace = analysis.levels.find((level) => level.kind === "terrace")?.elevationMetres ?? 0;
    const slabThickness = analysis.structure.slab.overallDepthMillimetres / 1000;
    floorLevels.forEach((level, index) => {
      const next = floorLevels[index + 1]?.elevationMetres ?? terrace;
      const storeyHeight = next - level.elevationMetres;
      if (level.kind !== "stilt") place(sized(box("#E7DFD2", 0.72), footprint.widthMetres, footprint.depthMetres, storeyHeight - slabThickness), footprint.xMinMetres, footprint.yMinMetres, level.elevationMetres, footprint.widthMetres, footprint.depthMetres, storeyHeight - slabThickness);
      const slab = sized(box("#9CA3AF"), footprint.widthMetres + 0.3, footprint.depthMetres + 0.3, slabThickness);
      place(slab, footprint.xMinMetres - 0.15, footprint.yMinMetres - 0.15, next - slabThickness, footprint.widthMetres + 0.3, footprint.depthMetres + 0.3, slabThickness);
      const columnSide = analysis.structure.column.sideMillimetres / 1000;
      analysis.structure.grid.positions.forEach((position) => {
        place(sized(box("#374151"), columnSide, columnSide, storeyHeight - slabThickness), position.xMetres - columnSide / 2, position.yMetres - columnSide / 2, level.elevationMetres, columnSide, columnSide, storeyHeight - slabThickness);
      });
    });
    const parapet = analysis.levels.find((level) => level.kind === "parapet")?.elevationMetres ?? terrace;
    if (parapet > terrace) place(sized(box("#D6D3D1"), footprint.widthMetres, footprint.depthMetres, parapet - terrace), footprint.xMinMetres, footprint.yMinMetres, terrace, footprint.widthMetres, footprint.depthMetres, parapet - terrace);
    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(plot.widthMetres, 0.02, plot.depthMetres)), new THREE.LineBasicMaterial({ color: "#DC2626" }));
    outline.position.set(plot.widthMetres / 2, 0.02, -plot.depthMetres / 2);
    scene.add(outline);

    let frame = 0;
    const loop = () => { frame = requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); };
    loop();
    return () => {
      cancelAnimationFrame(frame);
      controls.dispose();
      renderer.dispose();
      scene.traverse((object) => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); const material = object.material; (Array.isArray(material) ? material : [material]).forEach((entry) => entry.dispose()); } });
      renderer.domElement.remove();
    };
  }, [analysis]);

  return (
    <div>
      <div ref={containerRef} className="w-full overflow-hidden rounded-xl border border-gray-200" style={{ height: 420 }} aria-label="3D view of the building" />
      <p className="mt-1 text-[11px] text-text-soft">Frame as pre-designed: columns, slabs, walls (translucent). Red line: plot boundary. Footings are in the IFC file.</p>
    </div>
  );
};
