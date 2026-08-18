/**
 * Shared, email-safe UI primitives for the "Warm ink & iris" templates.
 *
 * Named exports only (no default export) so the react-email preview scanner does
 * NOT treat this file as a renderable template — only the files in `src/emails/*`
 * are emails. Every template composes these to stay visually consistent.
 */
import {
  Button,
  Column,
  Hr,
  Link,
  Row,
  Section,
  Text,
} from "@react-email/components";
import type { CSSProperties, ReactNode } from "react";

import { fonts, palette } from "./brand";

/** Signature mono, uppercase, tracked "eyebrow" label — the brand's hallmark. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <Text
      style={{
        margin: "0 0 12px",
        fontFamily: fonts.mono,
        fontSize: "11px",
        lineHeight: "16px",
        fontWeight: 600,
        letterSpacing: "0.14em",
        textTransform: "uppercase",
        color: palette.iris,
      }}
    >
      {children}
    </Text>
  );
}

/** Primary display heading inside the card. */
export function Title({ children }: { children: ReactNode }) {
  return (
    <Text
      style={{
        margin: "0 0 16px",
        fontFamily: fonts.display,
        fontSize: "24px",
        lineHeight: "30px",
        fontWeight: 600,
        letterSpacing: "-0.01em",
        color: palette.ink,
      }}
    >
      {children}
    </Text>
  );
}

/** Standard body paragraph. */
export function Paragraph({
  children,
  muted = false,
  small = false,
  style,
}: {
  children: ReactNode;
  muted?: boolean;
  small?: boolean;
  style?: CSSProperties;
}) {
  return (
    <Text
      style={{
        margin: "0 0 16px",
        fontFamily: fonts.sans,
        fontSize: small ? "13px" : "15px",
        lineHeight: small ? "20px" : "24px",
        color: muted ? palette.mutedInk : palette.ink,
        ...style,
      }}
    >
      {children}
    </Text>
  );
}

/** Solid iris call-to-action button. */
export function EmailButton({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Section style={{ margin: "8px 0 24px" }}>
      <Button
        href={href}
        style={{
          display: "inline-block",
          backgroundColor: palette.iris,
          color: palette.white,
          fontFamily: fonts.sans,
          fontSize: "15px",
          fontWeight: 600,
          lineHeight: "20px",
          textDecoration: "none",
          padding: "13px 26px",
          borderRadius: "10px",
        }}
      >
        {children}
      </Button>
    </Section>
  );
}

/**
 * "Trouble with the button?" fallback that prints the raw URL. This guarantees
 * the action link is present in BOTH the HTML and the plain-text rendering (and
 * therefore in the dev console-log fallback when RESEND_API_KEY is unset).
 */
export function LinkFallback({ url }: { url: string }) {
  return (
    <Text
      style={{
        margin: "0 0 8px",
        fontFamily: fonts.sans,
        fontSize: "12px",
        lineHeight: "18px",
        color: palette.mutedInk,
      }}
    >
      Or copy and paste this link into your browser:
      <br />
      <Link
        href={url}
        style={{
          color: palette.iris,
          textDecoration: "underline",
          wordBreak: "break-all",
        }}
      >
        {url}
      </Link>
    </Text>
  );
}

/** Neutral panel for quoted / echoed content (e.g. the user's own message). */
export function Panel({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "iris";
}) {
  const isIris = tone === "iris";
  return (
    <Section
      style={{
        margin: "0 0 20px",
        padding: "16px 18px",
        backgroundColor: isIris ? palette.irisTint : palette.panel,
        border: `1px solid ${isIris ? palette.irisTintBorder : palette.border}`,
        borderRadius: "10px",
      }}
    >
      {children}
    </Section>
  );
}

type CalloutTone = "success" | "danger" | "warning" | "iris";

const CALLOUT_TONE: Record<
  CalloutTone,
  { bg: string; border: string; ink: string }
> = {
  success: {
    bg: palette.successTint,
    border: palette.successBorder,
    ink: palette.successInk,
  },
  danger: {
    bg: palette.dangerTint,
    border: palette.dangerBorder,
    ink: palette.dangerInk,
  },
  warning: {
    bg: palette.warningTint,
    border: palette.warningBorder,
    ink: palette.warningInk,
  },
  iris: {
    bg: palette.irisTint,
    border: palette.irisTintBorder,
    ink: palette.irisInk,
  },
};

/** Tinted status callout (payment paid/failed, security notices). */
export function Callout({
  tone,
  title,
  children,
}: {
  tone: CalloutTone;
  title?: string;
  children: ReactNode;
}) {
  const c = CALLOUT_TONE[tone];
  return (
    <Section
      style={{
        margin: "0 0 20px",
        padding: "14px 18px",
        backgroundColor: c.bg,
        border: `1px solid ${c.border}`,
        borderRadius: "10px",
      }}
    >
      {title ? (
        <Text
          style={{
            margin: "0 0 4px",
            fontFamily: fonts.sans,
            fontSize: "14px",
            fontWeight: 600,
            lineHeight: "20px",
            color: c.ink,
          }}
        >
          {title}
        </Text>
      ) : null}
      <Text
        style={{
          margin: 0,
          fontFamily: fonts.sans,
          fontSize: "13px",
          lineHeight: "20px",
          color: c.ink,
        }}
      >
        {children}
      </Text>
    </Section>
  );
}

/** A single label/value row inside a detail table. */
export function DetailRow({
  label,
  value,
  emphasize = false,
  last = false,
}: {
  label: string;
  value: ReactNode;
  emphasize?: boolean;
  last?: boolean;
}) {
  return (
    <Row
      style={{
        borderBottom: last ? "none" : `1px solid ${palette.border}`,
      }}
    >
      <Column
        style={{
          padding: last ? "10px 0 0" : "10px 0",
          verticalAlign: "top",
          fontFamily: fonts.sans,
          fontSize: "14px",
          lineHeight: "20px",
          color: palette.mutedInk,
          width: "45%",
        }}
      >
        {label}
      </Column>
      <Column
        style={{
          padding: last ? "10px 0 0" : "10px 0",
          verticalAlign: "top",
          textAlign: "right",
          fontFamily: fonts.sans,
          fontSize: "14px",
          lineHeight: "20px",
          fontWeight: emphasize ? 700 : 500,
          color: palette.ink,
        }}
      >
        {value}
      </Column>
    </Row>
  );
}

/** Container for a set of `DetailRow`s. */
export function DetailTable({ children }: { children: ReactNode }) {
  return (
    <Section
      style={{
        margin: "0 0 24px",
        padding: "4px 18px",
        backgroundColor: palette.card,
        border: `1px solid ${palette.border}`,
        borderRadius: "10px",
      }}
    >
      {children}
    </Section>
  );
}

/** Render user-supplied multi-line text, preserving line breaks as `<br/>`. */
export function Multiline({
  text,
  style,
}: {
  text: string;
  style?: CSSProperties;
}) {
  const lines = text.split(/\r?\n/);
  return (
    <Text
      style={{
        margin: 0,
        fontFamily: fonts.sans,
        fontSize: "14px",
        lineHeight: "22px",
        color: palette.ink,
        ...style,
      }}
    >
      {lines.map((line, i) => (
        <span key={i}>
          {line}
          {i < lines.length - 1 ? <br /> : null}
        </span>
      ))}
    </Text>
  );
}

/** Thin brand divider. */
export function Divider() {
  return (
    <Hr
      style={{
        margin: "24px 0",
        border: "none",
        borderTop: `1px solid ${palette.border}`,
      }}
    />
  );
}
