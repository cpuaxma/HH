import {useEffect, useState} from 'react';
import {continueRender, delayRender, useCurrentFrame} from 'remotion';
import {LAYOUT} from '../config';

type Box = {id: string; x0: number; y0: number; x1: number; y1: number};

const visibleOpacity = (el: Element) => {
  let o = 1;
  for (let n: Element | null = el; n; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity || '1');
  return o;
};

// QA mode only: measures every [data-qa] element in the rendered frame and
// logs `QA {...}` with safe-zone, overlap and in-card violations. The still
// renderer collects these lines from the browser console.
export const QaProbe: React.FC = () => {
  const frame = useCurrentFrame();
  const [handle] = useState(() => delayRender('QA probe'));
  useEffect(() => {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const root = document.querySelector('[data-qa-root]') as HTMLElement | null;
        const origin = root?.getBoundingClientRect() ?? {left: 0, top: 0, width: 1080};
        const k = 1080 / (origin.width || 1080);
        const box = (el: Element, id: string): Box => {
          const r = el.getBoundingClientRect();
          return {id, x0: (r.left - origin.left) * k, y0: (r.top - origin.top) * k, x1: (r.right - origin.left) * k, y1: (r.bottom - origin.top) * k};
        };
        const els = Array.from(document.querySelectorAll('[data-qa]')).filter((el) => visibleOpacity(el) > 0.5);
        const boxes = els.map((el) => ({el, b: box(el, el.getAttribute('data-qa') ?? '?')}));
        const {safe} = LAYOUT;
        const tol = 0.5;
        const issues: string[] = [];
        for (const {b} of boxes)
          if (b.x0 < safe.x0 - tol || b.x1 > safe.x1 + tol || b.y0 < safe.y0 - tol || b.y1 > safe.y1 + tol)
            issues.push(`outside safe zone: ${b.id} [${b.x0.toFixed(0)},${b.y0.toFixed(0)} – ${b.x1.toFixed(0)},${b.y1.toFixed(0)}]`);
        const blocks = boxes.filter(({el}) => el.hasAttribute('data-qa-block')).map(({b}) => b);
        for (let i = 0; i < blocks.length; i++)
          for (let j = i + 1; j < blocks.length; j++) {
            const a = blocks[i];
            const c = blocks[j];
            if (Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0) > 1 && Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0) > 1) issues.push(`overlap: ${a.id} × ${c.id}`);
          }
        const card = boxes.find(({b}) => b.id === 'card')?.b;
        if (card)
          for (const {el, b} of boxes)
            if (el.hasAttribute('data-qa-in') && (b.x0 < card.x0 - tol || b.x1 > card.x1 + tol || b.y0 < card.y0 - tol || b.y1 > card.y1 + tol))
              issues.push(`outside card: ${b.id}`);
        for (const {el, b} of boxes) {
          const h = el as HTMLElement;
          if (b.id !== 'card' && h.scrollWidth > h.clientWidth + 1 && getComputedStyle(h).overflow === 'hidden') issues.push(`clipped text: ${b.id}`);
        }
        console.log('QA ' + JSON.stringify({frame, issues, boxes: boxes.map(({b}) => ({...b, x0: Math.round(b.x0), y0: Math.round(b.y0), x1: Math.round(b.x1), y1: Math.round(b.y1)}))}));
        continueRender(handle);
      }),
    );
  }, [frame, handle]);
  return null;
};
