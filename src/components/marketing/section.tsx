import { cn } from "@/lib/utils";

/**
 * Shared layout primitives for the public/marketing site. Keep marketing pages
 * declarative and consistent: every band is a `<Section>` wrapping a
 * `<Container>`, and most open with a `<SectionHeading>`.
 *
 * Presentational + server-rendered (no client JS) so marketing pages stay
 * static and fast.
 */

const MAX_WIDTHS = {
  default: "max-w-6xl",
  prose: "max-w-3xl",
  wide: "max-w-7xl",
} as const;

export function Container({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"div"> & { size?: keyof typeof MAX_WIDTHS }) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-4 sm:px-6",
        MAX_WIDTHS[size],
        className,
      )}
      {...props}
    />
  );
}

export function Section({
  className,
  containerSize,
  containerClassName,
  children,
  ...props
}: React.ComponentProps<"section"> & {
  containerSize?: keyof typeof MAX_WIDTHS;
  containerClassName?: string;
}) {
  return (
    <section className={cn("py-20 md:py-28", className)} {...props}>
      <Container size={containerSize} className={containerClassName}>
        {children}
      </Container>
    </section>
  );
}

/** The signature tracked-mono label used to open a section. */
export function Eyebrow({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("eyebrow text-primary", className)} {...props} />;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  as: Heading = "h2",
  className,
  titleClassName,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "left" | "center";
  as?: "h1" | "h2";
  className?: string;
  titleClassName?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4",
        align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl",
        className,
      )}
    >
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <Heading
        className={cn(
          "font-display font-semibold tracking-tight text-balance",
          Heading === "h1"
            ? "text-4xl sm:text-5xl"
            : "text-3xl sm:text-4xl",
          titleClassName,
        )}
      >
        {title}
      </Heading>
      {description ? (
        <p className="text-lg leading-relaxed text-muted-foreground text-pretty">
          {description}
        </p>
      ) : null}
    </div>
  );
}
