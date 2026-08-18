import { Check, Minus } from "lucide-react";

import { FEATURE_MATRIX, PLANS, type MatrixValue } from "@/lib/plans";

function Cell({ value }: { value: MatrixValue }) {
  if (value === true)
    return (
      <>
        <Check className="mx-auto size-4.5 text-primary" aria-hidden="true" />
        <span className="sr-only">Included</span>
      </>
    );
  if (value === false)
    return (
      <>
        <Minus className="mx-auto size-4.5 text-muted-foreground/50" aria-hidden="true" />
        <span className="sr-only">Not included</span>
      </>
    );
  return <span className="text-sm font-medium">{value}</span>;
}

/** Full plan comparison table. Scrolls horizontally on small screens. */
export function FeatureMatrix() {
  return (
    <div className="relative overflow-x-auto scrollbar-thin">
      <table className="w-full min-w-[46rem] border-separate border-spacing-0 text-left">
        <thead>
          <tr>
            <th
              scope="col"
              className="sticky left-0 z-10 bg-background py-4 pr-4 align-bottom font-display text-lg font-semibold tracking-tight"
            >
              Compare plans
            </th>
            {PLANS.map((plan) => (
              <th
                scope="col"
                key={plan.id}
                className="w-40 px-4 py-4 text-center align-bottom"
              >
                <span className="font-display text-lg font-semibold tracking-tight">
                  {plan.name}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {FEATURE_MATRIX.map((group) => (
            <FeatureGroup key={group.section} group={group} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FeatureGroup({
  group,
}: {
  group: (typeof FEATURE_MATRIX)[number];
}) {
  return (
    <>
      <tr>
        <th
          scope="colgroup"
          colSpan={PLANS.length + 1}
          className="sticky left-0 border-b bg-muted/40 px-0 py-2.5 pl-0"
        >
          <span className="eyebrow text-muted-foreground">{group.section}</span>
        </th>
      </tr>
      {group.rows.map((row) => (
        <tr key={row.label} className="group/row">
          <th
            scope="row"
            className="sticky left-0 z-10 border-b bg-background py-3 pr-4 text-sm font-normal text-foreground"
          >
            {row.label}
          </th>
          {PLANS.map((plan) => (
            <td
              key={plan.id}
              className="border-b px-4 py-3 text-center text-muted-foreground"
            >
              <Cell value={row.values[plan.id]} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
