import React, { useRef } from 'react';
import { GripVertical, Settings2 } from 'lucide-react';
import { Button } from '../../components/ui/button.jsx';

// Dashboard cards can sit side by side. Test both axes and ignore empty Add widget slots.
function widgetUnderPointer(event) {
  const grid = event.currentTarget.closest('.dashboard-widget-grid');
  const widgets = [...grid.querySelectorAll('[data-widget]')];
  return widgets.findIndex((widget) => {
    const { left, right, top, bottom } = widget.getBoundingClientRect();
    return (
      event.clientX >= left &&
      event.clientX <= right &&
      event.clientY >= top &&
      event.clientY <= bottom
    );
  });
}

export function WidgetToolbar({ name, index, disabled, onMove, onHighlight, onEdit }) {
  const dragDestination = useRef(null);
  function startDrag(event) {
    if (event.button !== 0) return;
    dragDestination.current = index;
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function trackDrag(event) {
    if (dragDestination.current === null) return;
    const destination = widgetUnderPointer(event);
    if (destination >= 0) {
      dragDestination.current = destination;
      onHighlight(destination);
    }
    if (event.clientY > window.innerHeight - 45) window.scrollBy(0, 12);
    if (event.clientY < 45) window.scrollBy(0, -12);
  }
  function clearDrag() {
    dragDestination.current = null;
    onHighlight(null);
  }
  function finishDrag() {
    const destination = dragDestination.current;
    clearDrag();
    if (destination !== null) onMove(index, destination);
  }
  function handleArrowKey(event) {
    const offset = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key];
    if (!offset) return;
    event.preventDefault();
    onMove(index, index + offset);
  }
  return (
    <div className="widget-toolbar">
      <Button
        size="icon-sm"
        variant="ghost"
        disabled={disabled}
        style={{ touchAction: 'none' }}
        aria-label={`Move ${name}`}
        title="Drag to move; arrow keys also move"
        onPointerDown={startDrag}
        onPointerMove={trackDrag}
        onPointerUp={finishDrag}
        onPointerCancel={clearDrag}
        onLostPointerCapture={clearDrag}
        onKeyDown={handleArrowKey}
      >
        <GripVertical />
      </Button>
      <Button
        size="icon-sm"
        variant="ghost"
        disabled={disabled}
        aria-label={`Settings for ${name}`}
        onClick={onEdit}
      >
        <Settings2 />
      </Button>
    </div>
  );
}
