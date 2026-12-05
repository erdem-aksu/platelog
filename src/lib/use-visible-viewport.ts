'use client';

import { useEffect, useState } from 'react';

interface VisibleViewport {
  top: number;
  height: number;
  keyboardInset: number;
}

export function useVisibleViewport(): VisibleViewport {
  const [viewport, setViewport] = useState<VisibleViewport>({
    top: 0,
    height: 0,
    keyboardInset: 0,
  });

  useEffect(() => {
    const visualViewport = window.visualViewport;
    const updateViewport = () => {
      const height = visualViewport?.height ?? window.innerHeight;
      const nextViewport = {
        top: visualViewport?.offsetTop ?? 0,
        height,
        keyboardInset: Math.max(0, window.innerHeight - height),
      };

      setViewport((current) =>
        current.top === nextViewport.top &&
        current.height === nextViewport.height &&
        current.keyboardInset === nextViewport.keyboardInset
          ? current
          : nextViewport
      );
    };

    visualViewport?.addEventListener('resize', updateViewport);
    visualViewport?.addEventListener('scroll', updateViewport);
    window.addEventListener('resize', updateViewport);
    updateViewport();

    return () => {
      visualViewport?.removeEventListener('resize', updateViewport);
      visualViewport?.removeEventListener('scroll', updateViewport);
      window.removeEventListener('resize', updateViewport);
    };
  }, []);

  return viewport;
}
