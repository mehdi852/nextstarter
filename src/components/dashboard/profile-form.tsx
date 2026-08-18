"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  updateProfileSchema,
  type UpdateProfileInput,
} from "@/lib/validations/account";
import { updateProfileAction } from "@/app/dashboard/actions";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

export function ProfileForm({ defaultName }: { defaultName: string }) {
  const [pending, startTransition] = useTransition();
  const form = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { name: defaultName },
  });

  const onSubmit = (values: UpdateProfileInput) => {
    startTransition(async () => {
      const result = await updateProfileAction(values);
      if (result.ok) {
        toast.success(result.message ?? "Saved.");
        form.reset(values);
      } else {
        for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(key as keyof UpdateProfileInput, {
            message: messages[0],
          });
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
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Display name</FormLabel>
              <FormControl>
                <Input placeholder="Ada Lovelace" autoComplete="name" {...field} />
              </FormControl>
              <FormDescription>
                This is the name shown across your account.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type="submit"
          loading={pending}
          disabled={!form.formState.isDirty}
        >
          Save changes
        </Button>
      </form>
    </Form>
  );
}
