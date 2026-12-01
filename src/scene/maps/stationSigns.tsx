import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { once } from '../toyKit';

const noRaycast = () => null;

// Canvas text for station signs, kept apart from stationProps so the town gate does not pull the whole station into the city chunk.
export function signTexture(name: string, width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  return once(`station:sign:${name}`, () => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const c = canvas.getContext('2d');
    if (!c) return null;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    draw(c);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  });
}

export function write(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string) {
  c.fillStyle = color;
  c.font = `bold ${size}px Arial, sans-serif`;
  c.fillText(text, x, y);
}

export function Sign({
  texture,
  size,
  fallback,
  ...props
}: { texture: THREE.Texture | null; size: [number, number]; fallback: string } & ThreeElements['mesh']) {
  return (
    <mesh raycast={noRaycast} {...props}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={texture} color={texture ? '#ffffff' : fallback} />
    </mesh>
  );
}
