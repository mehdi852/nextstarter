export type Step = { title: string; description: string };

/** Numbered "how it works" steps with a subtle connecting rule on desktop. */
export function HowItWorks({ steps }: { steps: Step[] }) {
  return (
    <ol className="relative grid gap-10 md:grid-cols-3 md:gap-8">
      {/* Connector line behind the numbers (desktop only). */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-6 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent md:block"
      />
      {steps.map((step, i) => (
        <li key={step.title} className="relative flex flex-col">
          <span className="flex size-12 items-center justify-center rounded-xl border bg-card font-mono text-lg font-semibold text-primary shadow-sm">
            {String(i + 1).padStart(2, "0")}
          </span>
          <h3 className="mt-5 font-display text-lg font-semibold tracking-tight">
            {step.title}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground text-pretty">
            {step.description}
          </p>
        </li>
      ))}
    </ol>
  );
}
