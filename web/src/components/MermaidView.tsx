import React, { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';
import { Check, Copy, Maximize2, Minus, Plus, X } from 'lucide-react';
import type { Translations } from '../i18n';
import { Tooltip } from './Tooltip';

interface MermaidViewProps {
  code: string;
  theme: 'dark' | 'light';
  title?: string;
  t?: Translations;
}

export const MermaidView: React.FC<MermaidViewProps> = ({ code, theme, title, t }) => {
  const reactId = useId().replace(/:/g, '');
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [copied, setCopied] = useState(false);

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

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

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

  return (
    <>
      <div className="mermaid-wrapper">
        <div className="mermaid-toolbar">
          {t ? (
            <>
              <Tooltip title={t.tips.copyMermaid.title} description={t.tips.copyMermaid.desc}>
                <button className="btn btn-sm" onClick={handleCopy}>
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                </button>
              </Tooltip>
              <Tooltip title={t.tips.expandDiagram.title} description={t.tips.expandDiagram.desc}>
                <button
                  className="btn btn-sm"
                  onClick={() => {
                    setZoom(100);
                    setExpanded(true);
                  }}
                >
                  <Maximize2 size={12} /> {t.expand}
                </button>
              </Tooltip>
            </>
          ) : (
            <button className="btn btn-sm" onClick={() => setExpanded(true)}>
              <Maximize2 size={12} />
            </button>
          )}
        </div>
        <div className="mermaid-box" dangerouslySetInnerHTML={{ __html: svg }} />
      </div>

      {expanded && (
        <div className="modal-backdrop" onClick={() => setExpanded(false)}>
          <div className="diagram-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="diagram-modal-head">
              <strong>{title || t?.diagramModalTitle || 'Diagram'}</strong>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  className="btn btn-sm"
                  onClick={() => setZoom((z) => Math.max(50, z - 20))}
                >
                  <Minus size={13} />
                </button>
                <span className="badge badge-neutral">{zoom}%</span>
                <button
                  className="btn btn-sm"
                  onClick={() => setZoom((z) => Math.min(260, z + 20))}
                >
                  <Plus size={13} />
                </button>
                <button className="btn btn-sm" onClick={() => setZoom(100)}>
                  100%
                </button>
                <button className="btn btn-sm" onClick={handleCopy}>
                  {copied ? <Check size={12} /> : <Copy size={12} />} Mermaid
                </button>
                <button className="btn btn-sm" onClick={() => setExpanded(false)}>
                  <X size={14} />
                </button>
              </div>
            </div>
            <div className="diagram-modal-canvas">
              <div
                style={{
                  transform: `scale(${zoom / 100})`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.15s ease',
                  width: '100%',
                  display: 'flex',
                  justifyContent: 'center',
                }}
                dangerouslySetInnerHTML={{ __html: svg }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
