import { AppButton } from './app-ui.jsx';
import React, { useEffect, useRef } from 'react';
import { dropIndex } from '../lib/dragOrder.js';
export function DragHandle({ name, index, count, disabled, onMove }) {
  const drag = useRef(null);
  function clear() {
    const d = drag.current;
    if (!d) return;
    cancelAnimationFrame(d.frame);
    d.rows.forEach((row) => row.classList.remove('sort-before', 'sort-after', 'sort-source'));
    drag.current = null;
  }
  useEffect(() => () => clear(), []);
  function mark(d) {
    d.rows.forEach((row) => row.classList.remove('sort-before', 'sort-after'));
    d.to = dropIndex(
      d.rows.map((row) => {
        const r = row.getBoundingClientRect();
        return r.top + r.height / 2;
      }),
      d.y,
      index,
    );
    if (d.to !== index) d.rows[d.to].classList.add(d.to < index ? 'sort-before' : 'sort-after');
  }
  function tick() {
    const d = drag.current;
    if (!d?.moved) return;
    let scroller = d.list;
    while (
      scroller &&
      !(
        scroller.scrollHeight > scroller.clientHeight &&
        /(auto|scroll)/.test(getComputedStyle(scroller).overflowY)
      )
    )
      scroller = scroller.parentElement;
    const bounds = scroller?.getBoundingClientRect() || {
      top: 0,
      bottom: window.innerHeight,
    };
    const speed = d.y < bounds.top + 40 ? -9 : d.y > bounds.bottom - 40 ? 9 : 0;
    if (speed) {
      if (scroller) scroller.scrollTop += speed;
      else window.scrollBy(0, speed);
    }
    mark(d);
    d.frame = requestAnimationFrame(tick);
  }
  return (
    <AppButton
      type="button"
      className="vertical-drag-handle"
      disabled={disabled || count < 2}
      aria-label={`Reorder ${name}, position ${index + 1}`}
      title="Drag to reorder · arrow keys to move"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        const list = e.currentTarget.closest('[data-sort-list]');
        if (!list) return;
        const rows = [...list.querySelectorAll('[data-sort-item]')].filter(
          (row) => row.closest('[data-sort-list]') === list,
        );
        drag.current = {
          list,
          rows,
          y: e.clientY,
          startY: e.clientY,
          to: index,
          moved: false,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        d.y = e.clientY;
        if (!d.moved && Math.abs(d.y - d.startY) > 6) {
          d.moved = true;
          d.rows[index]?.classList.add('sort-source');
          tick();
        }
      }}
      onPointerUp={() => {
        const d = drag.current;
        if (!d) return;
        const to = d.to,
          moved = d.moved;
        clear();
        if (moved && to !== index) onMove(to);
      }}
      onPointerCancel={clear}
      onLostPointerCapture={clear}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          clear();
          return;
        }
        if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault();
        const to = index + (e.key === 'ArrowUp' ? -1 : 1);
        if (to >= 0 && to < count) onMove(to);
      }}
    >
      <span aria-hidden="true">⋮</span>
    </AppButton>
  );
}
