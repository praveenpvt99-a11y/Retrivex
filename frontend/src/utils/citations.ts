/**
 * Converts standalone inline citation references like `[1]` (that are not markdown links)
 * into special internal links `#retrivex-cite-1` so react-markdown renders them cleanly
 * as interactive citation pills while preserving tables, lists, and code blocks.
 */
export function linkifyCitations(markdown: string, validNumbers: Set<number>): string {
  if (validNumbers.size === 0) return markdown;

  // Split around fenced code blocks and inline code so code samples are untouched
  const segments = markdown.split(/(```[\s\S]*?```|`[^`\n]+`)/g);

  return segments
    .map((segment, idx) => {
      if (idx % 2 === 1) return segment; // code block or inline code
      return segment.replace(/\[(\d+)\](?!\()/g, (match, numStr: string) => {
        const num = Number.parseInt(numStr, 10);
        if (!validNumbers.has(num)) return match;
        return `[${num}](#retrivex-cite-${num})`;
      });
    })
    .join("");
}

export const CITATION_HREF_PREFIX = "#retrivex-cite-";
