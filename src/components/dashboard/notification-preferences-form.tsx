"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  notificationPreferencesSchema,
  type NotificationPreferencesInput,
} from "@/lib/validations/account";
import { updateNotificationPreferencesAction } from "@/app/dashboard/actions";
import { Form, FormField } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";

type FieldName = keyof NotificationPreferencesInput;

const CHANNELS: Array<{ name: FieldName; title: string; description: string }> = [
  {
    name: "emailEnabled",
    title: "Email notifications",
    description: "Master switch for everything we send to your inbox.",
  },
  {
    name: "inAppEnabled",
    title: "In-app notifications",
    description: "Show alerts in the notification center.",
  },
];

const EMAIL_CATEGORIES: Array<{
  name: FieldName;
  title: string;
  description: string;
}> = [
  { name: "emailProduct", title: "Product updates", description: "New features and improvements." },
  { name: "emailSecurity", title: "Security alerts", description: "Sign-ins and account changes." },
  { name: "emailBilling", title: "Billing & receipts", description: "Invoices, renewals, and payment issues." },
  { name: "emailOrganization", title: "Organization activity", description: "Invitations and member changes." },
  { name: "emailModeration", title: "Moderation notices", description: "Reports and content decisions." },
  { name: "emailMarketing", title: "Tips & offers", description: "Occasional news and promotions." },
];

function PrefRow({
  id,
  title,
  description,
  checked,
  disabled,
  onChange,
  onBlur,
  name,
}: {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  onBlur: () => void;
  name: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-4">
      <div className="min-w-0 space-y-0.5">
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {title}
        </label>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Switch
        id={id}
        name={name}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        onBlur={onBlur}
      />
    </div>
  );
}

export function NotificationPreferencesForm({
  defaults,
}: {
  defaults: NotificationPreferencesInput;
}) {
  const [pending, startTransition] = useTransition();
  const form = useForm<NotificationPreferencesInput>({
    resolver: zodResolver(notificationPreferencesSchema),
    defaultValues: defaults,
  });

  // Local mirror of the email master switch (drives the disabled state of the
  // category rows) — avoids RHF's non-memoizable `watch()`.
  const [emailEnabled, setEmailEnabled] = useState(defaults.emailEnabled);

  const onSubmit = (values: NotificationPreferencesInput) => {
    startTransition(async () => {
      const result = await updateNotificationPreferencesAction(values);
      if (result.ok) {
        toast.success(result.message ?? "Preferences saved.");
        form.reset(values);
      } else {
        toast.error(result.message ?? "Could not save preferences.");
      }
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <section>
          <h3 className="font-display text-base font-semibold text-foreground">
            Channels
          </h3>
          <div className="mt-2 divide-y divide-border">
            {CHANNELS.map((c) => (
              <FormField
                key={c.name}
                control={form.control}
                name={c.name}
                render={({ field }) => (
                  <PrefRow
                    id={c.name}
                    title={c.title}
                    description={c.description}
                    checked={field.value}
                    onChange={(checked) => {
                      field.onChange(checked);
                      if (c.name === "emailEnabled") setEmailEnabled(checked);
                    }}
                    onBlur={field.onBlur}
                    name={field.name}
                  />
                )}
              />
            ))}
          </div>
        </section>

        <Separator />

        <section>
          <h3 className="font-display text-base font-semibold text-foreground">
            Email topics
          </h3>
          <p className="text-sm text-muted-foreground">
            Choose which emails you receive. Disabled while email notifications
            are off.
          </p>
          <div className="mt-2 divide-y divide-border">
            {EMAIL_CATEGORIES.map((c) => (
              <FormField
                key={c.name}
                control={form.control}
                name={c.name}
                render={({ field }) => (
                  <PrefRow
                    id={c.name}
                    title={c.title}
                    description={c.description}
                    checked={field.value}
                    disabled={!emailEnabled}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                  />
                )}
              />
            ))}
          </div>
        </section>

        <Button
          type="submit"
          loading={pending}
          disabled={!form.formState.isDirty}
        >
          Save preferences
        </Button>
      </form>
    </Form>
  );
}
