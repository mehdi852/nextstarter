/**
 * Shared email chrome for every NextStarter transactional template:
 * `<EmailLayout>` = document + preheader + warm-paper canvas + centered card,
 * a branded header wordmark, and a footer with company identity + legal /
 * preference links.
 *
 * Named exports only, so the react-email preview does not render this as a
 * standalone email — templates in `src/emails/*` compose it.
 */
import {
  Body,
  Column,
  Container,
  Head,
  Html,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import type { ReactNode } from "react";

import { emailSite, fonts, palette } from "./brand";

/** Iris tile + wordmark, rebuilt email-safe (no inline SVG — Gmail strips it). */
function Header() {
  return (
    <Section style={{ padding: "4px 0 24px" }}>
      <Row>
        <Column style={{ verticalAlign: "middle", width: "40px" }}>
          <table
            role="presentation"
            cellPadding={0}
            cellSpacing={0}
            style={{ borderCollapse: "collapse" }}
          >
            <tbody>
              <tr>
                <td
                  align="center"
                  style={{
                    width: "34px",
                    height: "34px",
                    backgroundColor: palette.iris,
                    borderRadius: "9px",
                    color: palette.white,
                    fontFamily: fonts.sans,
                    fontSize: "19px",
                    lineHeight: "34px",
                    textAlign: "center",
                    fontWeight: 700,
                  }}
                >
                  {/* four-point star — a nod to *Starter* */}
                  &#10022;
                </td>
              </tr>
            </tbody>
          </table>
        </Column>
        <Column style={{ verticalAlign: "middle", paddingLeft: "12px" }}>
          <Text
            style={{
              margin: 0,
              fontFamily: fonts.display,
              fontSize: "18px",
              lineHeight: "34px",
              fontWeight: 600,
              letterSpacing: "-0.01em",
              color: palette.ink,
            }}
          >
            Next<span style={{ color: palette.iris }}>Starter</span>
          </Text>
        </Column>
      </Row>
    </Section>
  );
}

function Footer() {
  const linkStyle = {
    color: palette.mutedInk,
    textDecoration: "underline",
    fontFamily: fonts.sans,
    fontSize: "12px",
  };
  return (
    <Section style={{ padding: "24px 8px 8px" }}>
      <Text
        style={{
          margin: "0 0 6px",
          fontFamily: fonts.sans,
          fontSize: "12px",
          lineHeight: "18px",
          color: palette.mutedInk,
        }}
      >
        <Link href={emailSite.homeUrl} style={linkStyle}>
          Home
        </Link>
        {"  ·  "}
        <Link href={emailSite.contactUrl} style={linkStyle}>
          Contact
        </Link>
        {"  ·  "}
        <Link href={emailSite.privacyUrl} style={linkStyle}>
          Privacy
        </Link>
        {"  ·  "}
        <Link href={emailSite.termsUrl} style={linkStyle}>
          Terms
        </Link>
      </Text>
      <Text
        style={{
          margin: "0 0 4px",
          fontFamily: fonts.sans,
          fontSize: "12px",
          lineHeight: "18px",
          color: palette.faintInk,
        }}
      >
        You received this message because you have an account with{" "}
        {emailSite.name}.{" "}
        <Link href={emailSite.preferencesUrl} style={linkStyle}>
          Manage email preferences
        </Link>
        .
      </Text>
      <Text
        style={{
          margin: 0,
          fontFamily: fonts.sans,
          fontSize: "12px",
          lineHeight: "18px",
          color: palette.faintInk,
        }}
      >
        {emailSite.legalName} · {emailSite.address}
      </Text>
    </Section>
  );
}

export interface EmailLayoutProps {
  /** Inbox preheader text (shown after the subject in most clients). */
  preview: string;
  children: ReactNode;
}

export function EmailLayout({ preview, children }: EmailLayoutProps) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body
        style={{
          margin: 0,
          padding: "24px 12px",
          backgroundColor: palette.paper,
          fontFamily: fonts.sans,
          WebkitFontSmoothing: "antialiased",
        }}
      >
        <Container
          style={{
            maxWidth: "544px",
            margin: "0 auto",
          }}
        >
          <Header />
          <Section
            style={{
              padding: "36px 36px 32px",
              backgroundColor: palette.card,
              border: `1px solid ${palette.border}`,
              borderRadius: "16px",
            }}
          >
            {children}
          </Section>
          <Footer />
        </Container>
      </Body>
    </Html>
  );
}
