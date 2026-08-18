"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  changeEmailSchema,
  type ChangeEmailInput,
} from "@/lib/validations/account";
import { changeEmailAction } from "@/app/dashboard/actions";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";

export function ChangeEmailForm({
  currentEmail,
  emailVerified,
  hasPassword,
}: {
  currentEmail: string;
  emailVerified: boolean;
  hasPassword: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const form = useForm<ChangeEmailInput>({
    resolver: zodResolver(changeEmailSchema),
    defaultValues: { email: currentEmail, currentPassword: "" },
  });

  const onSubmit = (values: ChangeEmailInput) => {
    startTransition(async () => {
      const result = await changeEmailAction(values);
      if (result.ok) {
        toast.success(result.message ?? "Email updated.");
        form.reset({ email: values.email, currentPassword: "" });
      } else {
        for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(key as keyof ChangeEmailInput, { message: messages[0] });
        }
        if (result.message) toast.error(result.message);
      }
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Email address
                <Badge
                  variant={emailVerified ? "success" : "warning"}
                  className="ml-1"
                >
                  {emailVerified ? "Verified" : "Unverified"}
                </Badge>
              </FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {hasPassword ? (
          <FormField
            control={form.control}
            name="currentPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Current password</FormLabel>
                <FormControl>
                  <Input
                    type="password"
                    autoComplete="current-password"
                    placeholder="Confirm it's you"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : null}

        <p className="text-sm text-muted-foreground">
          Changing your email signs you out of verification until you confirm the
          new address from your inbox.
        </p>

        <Button
          type="submit"
          loading={pending}
          disabled={!form.formState.isDirty}
        >
          Update email
        </Button>
      </form>
    </Form>
  );
}
