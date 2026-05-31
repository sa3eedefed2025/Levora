import React, { useEffect, useRef, useState } from "react";

interface SafeChartWrapperProps {
  children: React.ReactNode;
  height?: number | string;
  minHeight?: number;
}

export default function SafeChartWrapper({ children, height = 300, minHeight = 300 }: SafeChartWrapperProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [hasSize, setHasSize] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!ref.current) return;

    const observer = new ResizeObserver((entries) => {
      const { width, height: rectHeight } = entries[0].contentRect;
      if (width > 0 && rectHeight > 0) {
        setHasSize(true);
      }
    });

    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (hasSize) {
      // Hard gate delay to ensure DOM is 100% stable
      const timer = setTimeout(() => {
        setReady(true);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [hasSize]);

  return (
    <div 
      ref={ref} 
      className="w-full relative" 
      style={{ 
        height: typeof height === 'number' ? `${height}px` : height,
        minHeight: `${minHeight}px`
      }}
    >
      {ready ? (
        children
      ) : (
        <div className="w-full h-full bg-neutral-50/50 animate-pulse rounded-2xl flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-neutral-200 border-t-neutral-800 rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
}
