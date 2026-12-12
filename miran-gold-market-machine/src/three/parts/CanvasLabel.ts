import {useMemo, useRef} from 'react';
import * as THREE from 'three';

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

/**
 * A canvas texture that is redrawn only when `key` changes (ticking price tags, the
 * balance numbers). Fonts are loaded before the canvas mounts (see FontGate).
 */
export const useCanvasTexture = (w: number, h: number, key: string, draw: Draw) => {
  const {canvas, tex} = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return {canvas: c, tex: t};
  }, [w, h]);
  const last = useRef('');
  if (last.current !== key) {
    last.current = key;
    const g = canvas.getContext('2d')!;
    g.clearRect(0, 0, w, h);
    draw(g, w, h);
    tex.needsUpdate = true;
  }
  return tex;
};
