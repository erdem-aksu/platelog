'use client';

import { useEffect, useState, type HTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { useVisibleViewport } from '@/lib/use-visible-viewport';
import { useModalBackClose } from '@/lib/use-modal-back-close';

type ViewportPortalProps = HTMLAttributes<HTMLDivElement> & {
  onBackClose?: () => void;
};

export function ViewportPortal({
  children,
  className,
  style,
  onBackClose,
  ...props
}: ViewportPortalProps) {
  const viewport = useVisibleViewport();
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);
  useModalBackClose(() => onBackClose?.(), Boolean(onBackClose));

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
