// Kept apart from beachProps so the town can anchor a boat at its pier without pulling the whole island into the city chunk.
import { useRef } from 'react';
import * as THREE from 'three';
import { useMapFrame } from './mapVisibility';
import { box, cyl, lathe, merge, once, paint, rbox, toyMaterial, type Vec3 } from './toyKit';

const HALF = Math.PI / 2;

/** Open hull: a lathe bowl stretched along x. */
export const hullParts = (length: number, width: number, color: string, trim: string) => {
  const bowl = (profile: ReadonlyArray<readonly [number, number]>, paintColor: string) =>
    paint(lathe(profile, 24), paintColor, { scale: [length, 1, width], shade: 0.2 });
  return [
    bowl([[0, 0], [0.3, 0.02], [0.45, 0.13], [0.5, 0.28]], color),
    bowl([[0.5, 0.28], [0.52, 0.34], [0.45, 0.34]], trim),
    bowl([[0.45, 0.34], [0.38, 0.17], [0.25, 0.1], [0, 0.09]], '#b47b4e'),
  ];
};

export const rowboatParts = () => [
  ...hullParts(1.6, 0.74, '#2563eb', '#f8fafc'),
  ...[-0.3, 0.25].map((x) => paint(rbox(0.13, 0.04, 0.6, 0.01), '#8a5138', { at: [x, 0.25, 0] })),
  ...[-1, 1].flatMap((s) => [
    paint(cyl(0.018, 0.018, 0.9, 8), '#d9a066', { rot: [0, 0, HALF], at: [0, 0.34, s * 0.2] }),
    paint(box(0.24, 0.02, 0.09), '#d9a066', { at: [0.5, 0.34, s * 0.2] }),
  ]),
];

const rowboatGeometry = () => once('beach:rowboat', () => merge(rowboatParts()));

/** An anchored rowing boat, rocking on the water. Its long side runs along x. */
export function Rowboat({ position = [0, 0, 0], rotationY = 0 }: { position?: Vec3; rotationY?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useMapFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.position.y = Math.sin(t * 1.6) * 0.025;
    ref.current.rotation.x = Math.sin(t * 1.3) * 0.05;
  });
  return (
    <group position={position as [number, number, number]} rotation={[0, rotationY, 0]}>
      <mesh ref={ref} geometry={rowboatGeometry()} material={toyMaterial()} castShadow raycast={() => null} />
    </group>
  );
}
