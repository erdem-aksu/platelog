'use client';

import React, { useCallback, useLayoutEffect, useRef } from 'react';

type AutoResizeTextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export function AutoResizeTextarea({
  className = '',
  value,
  onInput,
  ...props
}: AutoResizeTextareaProps) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  const adjustHeight = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  useLayoutEffect(() => {
    adjustHeight();
  }, [value, adjustHeight]);

  useLayoutEffect(() => {
    window.addEventListener('resize', adjustHeight);
    return () => window.removeEventListener('resize', adjustHeight);
  }, [adjustHeight]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onInput={(e) => {
        adjustHeight();
        onInput?.(e);
      }}
      className={`overflow-hidden resize-none ${className}`}
      {...props}
    />
  );
}
