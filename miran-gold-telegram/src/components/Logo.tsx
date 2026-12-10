import React from 'react';
import {Img, staticFile} from 'remotion';

/**
 * The supplied Miran Gold logo (public/logo.jpg, byte-for-byte copy of assets/logo.jpg).
 * It is never redrawn: the image is only scaled and shown through a circular window that
 * follows its own gold ring, so the square JPEG background does not show on the scene.
 */
const RING_CX = 0.496; // centre of the gold ring, as a share of the image size
const RING_CY = 0.476;
const WINDOW = 0.8; // the circular window's diameter, as a share of the image size

export const Logo: React.FC<{size: number; style?: React.CSSProperties}> = ({size, style}) => {
  const img = size / WINDOW;
  return (
    <div style={{width: size, height: size, borderRadius: '50%', overflow: 'hidden', position: 'relative', ...style}}>
      <Img
        src={staticFile('logo.jpg')}
        style={{
          position: 'absolute',
          width: img,
          height: img,
          left: size / 2 - RING_CX * img,
          top: size / 2 - RING_CY * img,
          maxWidth: 'none',
        }}
      />
    </div>
  );
};
