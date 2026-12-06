import React, { useEffect, useRef } from 'react';

interface AdSlotProps {
  htmlContent?: string;
  className?: string;
  label?: string;
}

export const AdSlot: React.FC<AdSlotProps> = ({
  htmlContent,
  className = '',
  label = 'مساحة إعلانية'
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !htmlContent || !htmlContent.trim()) return;

    container.innerHTML = '';

    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlContent.trim();

    Array.from(tempDiv.childNodes).forEach(node => {
      if (node.nodeName === 'SCRIPT') {
        const oldScript = node as HTMLScriptElement;
        const newScript = document.createElement('script');
        Array.from(oldScript.attributes).forEach(attr => {
          newScript.setAttribute(attr.name, attr.value);
        });
        if (oldScript.src) {
          newScript.async = false;
        }
        if (oldScript.innerHTML) {
          newScript.innerHTML = oldScript.innerHTML;
        }
        container.appendChild(newScript);
      } else {
        container.appendChild(node.cloneNode(true));
      }
    });

    return () => {
      container.innerHTML = '';
    };
  }, [htmlContent]);

  if (!htmlContent || !htmlContent.trim()) {
    return null;
  }

  return (
    <div className={`relative flex flex-col items-center justify-center my-4 overflow-hidden rounded-xl border border-[#262626] bg-[#141414]/90 p-2 text-center ${className}`}>
      <span className="text-[10px] text-neutral-500 mb-1 select-none font-sans uppercase tracking-wider">
        {label}
      </span>
      <div ref={containerRef} className="w-full flex items-center justify-center overflow-x-auto min-h-[50px]" />
    </div>
  );
};
