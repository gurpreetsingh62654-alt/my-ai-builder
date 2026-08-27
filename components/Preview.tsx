'use client';

import { useEffect, useRef } from 'react';

interface PreviewProps {
  onSelectLine?: (fileName: string, line: number) => void;
}

export default function Preview({ onSelectLine }: PreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    // Listen for click events coming from the preview iframe
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'ELEMENT_CLICKED') {
        const { source } = event.data; // e.g. "App.tsx:42"
        if (source && onSelectLine) {
          const [fileName, lineStr] = source.split(':');
          onSelectLine(fileName, parseInt(lineStr, 10));
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onSelectLine]);

  return (
    <div className="w-full h-full border rounded-lg overflow-hidden bg-white">
      <iframe
        ref={iframeRef}
        title="UI Preview"
        className="w-full h-full border-none"
        srcDoc={`
          <!DOCTYPE html>
          <html>
            <head>
              <script src="https://cdn.tailwindcss.com"></script>
            </head>
            <body>
              <div id="root"></div>
              <script>
                // Intercept clicks on elements tagged by the AST Tracer
                document.addEventListener('click', (e) => {
                  const target = e.target.closest('[data-component-source]');
                  if (target) {
                    e.preventDefault();
                    const source = target.getAttribute('data-component-source');
                    window.parent.postMessage({ type: 'ELEMENT_CLICKED', source }, '*');
                  }
                }, true);
              </script>
            </body>
          </html>
        `}
      />
    </div>
  );
}