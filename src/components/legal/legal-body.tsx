import { Fragment } from "react";

/**
 * Structured content model for legal documents — mirrors the blog's `BlogBlock`
 * approach. Copy is authored as data (plain strings), which keeps long prose
 * readable AND sidesteps `react/no-unescaped-entities` (the rule only flags
 * literal apostrophes/quotes in JSX text, not string values). The `node` variant
 * is the escape hatch for the few blocks that need a table, button, or inline
 * link. Rendered inside the shared `Prose` wrapper by `LegalPage`.
 */
export type LegalBlock =
  | { type: "p"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "node"; node: React.ReactNode };

export function LegalBlocks({ blocks }: { blocks: LegalBlock[] }) {
  return (
    <>
      {blocks.map((block, i) => {
        switch (block.type) {
          case "p":
            return <p key={i}>{block.text}</p>;
          case "h3":
            return <h3 key={i}>{block.text}</h3>;
          case "ul":
            return (
              <ul key={i}>
                {block.items.map((item, j) => (
                  <li key={j}>{item}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={i}>
                {block.items.map((item, j) => (
                  <li key={j}>{item}</li>
                ))}
              </ol>
            );
          case "node":
            return <Fragment key={i}>{block.node}</Fragment>;
          default:
            return null;
        }
      })}
    </>
  );
}
