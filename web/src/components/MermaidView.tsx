import React, { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';

interface MermaidViewProps {
  code: string;
  theme: 'dark' | 'light';
}

export const MermaidView: React.FC<MermaidViewProps> = ({ code, theme }) => {
  const reactId = useId().replace(/:/g, '');
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    mermaid.initialize({
      startOnLoad: false,
      theme: theme === 'dark' ? 'dark' : 'default',
      securityLevel: 'loose',
      flowchart: { curve: 'basis', useMaxWidth: true },
    });

    (async () => {
      try {
        const renderId = `mmd-${reactId}-${Date.now()}`;
        const result = await mermaid.render(renderId, code);
        if (!cancelled) {
          setSvg(result.svg);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
          setSvg('');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [code, theme, reactId]);

  if (error) {
    return (
      <div>
        <div className="badge badge-amber" style={{ marginBottom: 8 }}>
          Mermaid fallback (raw syntax)
        </div>
        <pre className="code-pre">{code}</pre>
      </div>
    );
  }

  return <div className="mermaid-box" dangerouslySetInnerHTML={{ __html: svg }} />;
};
