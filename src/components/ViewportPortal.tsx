'use client';

import { useEffect, useState, type HTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { useVisibleViewport } from '@/lib/use-visible-viewport';

type ViewportPortalProps = HTMLAttributes<HTMLDivElement>;

export function ViewportPortal({
  children,
  className,
  style,
  ...props
}: ViewportPortalProps) {
  const viewport = useVisibleViewport();
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setPortalRoot(document.body);
  }, []);

  if (!portalRoot) return null;

  return createPortal(
    <div
      {...props}
      className={className}
      style={{
        ...style,
        position: 'fixed',
        top: viewport.top,
        bottom: 'auto',
        height: viewport.height || '100dvh',
      }}
    >
      {children}
    </div>,
    portalRoot
  );
}
