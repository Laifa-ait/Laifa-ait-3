import React from "react";

function normalizeForHighlight(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function renderHighlightedSearchText(text: string, query: string): React.ReactNode {
  const tokens = normalizeForHighlight(query)
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  if (tokens.length === 0 || !text) return text;

  const chars = Array.from(text);
  const normChars = chars.map((ch) => normalizeForHighlight(ch));
  const normString = normChars.join("");
  const mask = new Array<boolean>(chars.length).fill(false);

  const charIndexByNormPos: number[] = [];
  normChars.forEach((nc, origIdx) => {
    for (let k = 0; k < nc.length; k += 1) {
      charIndexByNormPos.push(origIdx);
    }
  });

  for (const token of tokens) {
    let startPos = normString.indexOf(token);
    while (startPos !== -1) {
      for (let i = startPos; i < startPos + token.length; i += 1) {
        const origIdx = charIndexByNormPos[i];
        if (origIdx !== undefined) mask[origIdx] = true;
      }
      startPos = normString.indexOf(token, startPos + token.length);
    }
  }

  const segments: Array<{ text: string; highlighted: boolean }> = [];
  for (let i = 0; i < chars.length; i += 1) {
    const highlighted = mask[i];
    const last = segments[segments.length - 1];
    if (last && last.highlighted === highlighted) {
      last.text += chars[i];
    } else {
      segments.push({ text: chars[i], highlighted });
    }
  }

  return segments.map((seg, idx) =>
    seg.highlighted ? (
      <mark key={idx} className="bg-[#FEF7E6] text-[#1E242B] font-semibold rounded-xs px-0.5">
        {seg.text}
      </mark>
    ) : (
      <React.Fragment key={idx}>{seg.text}</React.Fragment>
    )
  );
}
