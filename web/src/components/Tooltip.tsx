import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface TooltipProps {
  title?: string;
  description: string;
  shortcut?: string;
  placement?: 'top' | 'bottom';
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({
  title,
  description,
  shortcut,
  placement = 'bottom',
  children,
}) => {
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; actualPlacement: 'top' | 'bottom' }>({
    top: 0,
    left: 0,
    actualPlacement: placement,
  });
  const timerRef = useRef<number | null>(null);

  const updatePos = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const tooltipWidth = 280;
    const margin = 10;

    let actualPlacement = placement;
    if (placement === 'bottom' && rect.bottom + 110 > window.innerHeight) {
      actualPlacement = 'top';
    } else if (placement === 'top' && rect.top < 110) {
      actualPlacement = 'bottom';
    }

    const centerX = rect.left + rect.width / 2;
    const clampedLeft = Math.max(
      tooltipWidth / 2 + margin,
      Math.min(window.innerWidth - tooltipWidth / 2 - margin, centerX)
    );

    setCoords({
      top: actualPlacement === 'bottom' ? rect.bottom + 8 : rect.top - 8,
      left: clampedLeft,
      actualPlacement,
    });
  };

  const handleEnter = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      updatePos();
      setVisible(true);
    }, 220);
  };

  const handleLeave = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setVisible(false);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <span
      ref={triggerRef}
      className="tooltip-trigger"
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onFocus={handleEnter}
      onBlur={handleLeave}
    >
      {children}
      {visible &&
        createPortal(
          <div
            className={`tooltip-bubble tooltip-${coords.actualPlacement}`}
            style={{ top: coords.top, left: coords.left }}
            role="tooltip"
          >
            {(title || shortcut) && (
              <div className="tooltip-head">
                {title && <span className="tooltip-title">{title}</span>}
                {shortcut && <kbd className="kbd">{shortcut}</kbd>}
              </div>
            )}
            <div className="tooltip-desc">{description}</div>
          </div>,
          document.body
        )}
    </span>
  );
};
