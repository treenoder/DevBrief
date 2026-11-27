import React, { useMemo } from 'react';
import type { GlossaryTerm } from '../types';

interface GlossaryTextProps {
  text: string;
  glossary: GlossaryTerm[];
  onSelectTerm: (term: GlossaryTerm) => void;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const GlossaryText: React.FC<GlossaryTextProps> = ({ text, glossary, onSelectTerm }) => {
  const parts = useMemo(() => {
    if (!glossary.length || !text) return [{ type: 'text' as const, value: text }];

    const sorted = [...glossary].sort((a, b) => b.term.length - a.term.length);
    const termMap = new Map(sorted.map((g) => [g.term.toLowerCase(), g]));
    const pattern = new RegExp(`(${sorted.map((g) => escapeRegExp(g.term)).join('|')})`, 'gi');

    const tokens = text.split(pattern);
    return tokens.map((tok) => {
      const matched = termMap.get(tok.toLowerCase());
      if (matched) {
        return { type: 'term' as const, value: tok, glossaryItem: matched };
      }
      return { type: 'text' as const, value: tok };
    });
  }, [text, glossary]);

  return (
    <>
      {parts.map((part, idx) =>
        part.type === 'term' ? (
          <span
            key={idx}
            className="glossary-chip"
            title={part.glossaryItem.shortDef}
            onClick={() => onSelectTerm(part.glossaryItem)}
          >
            {part.value}
          </span>
        ) : (
          <React.Fragment key={idx}>{part.value}</React.Fragment>
        )
      )}
    </>
  );
};
