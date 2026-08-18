import type { BlogBlock } from "@/lib/blog";
import { Prose } from "./prose";

/**
 * Renders a post's structured {@link BlogBlock}s as semantic HTML inside the
 * shared `Prose` wrapper, which supplies the "Warm ink & iris" typography. This
 * is the single seam to swap for compiled MDX later — the routes and metadata
 * that call it stay unchanged.
 */
export function PostBody({ blocks }: { blocks: BlogBlock[] }) {
  return (
    <Prose>
      {blocks.map((block, i) => {
        switch (block.type) {
          case "h2":
            return <h2 key={i}>{block.text}</h2>;
          case "h3":
            return <h3 key={i}>{block.text}</h3>;
          case "p":
            return <p key={i}>{block.text}</p>;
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
          case "quote":
            return <blockquote key={i}>{block.text}</blockquote>;
          case "code":
            return (
              <pre key={i}>
                <code>{block.code}</code>
              </pre>
            );
          default:
            return null;
        }
      })}
    </Prose>
  );
}
