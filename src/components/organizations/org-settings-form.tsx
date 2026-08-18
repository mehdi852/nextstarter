"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { updateOrganizationAction } from "@/app/dashboard/organizations/actions";
import {
  slugify,
  updateOrganizationSchema,
  type UpdateOrganizationInput,
} from "@/lib/validations/organization";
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

/** Rename an organization and change its slug (ADMIN/OWNER). */
export function OrgSettingsForm({
  organizationId,
  defaultName,
  defaultSlug,
}: {
  organizationId: string;
  defaultName: string;
  defaultSlug: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [slugEdited, setSlugEdited] = useState(false);

  const form = useForm<UpdateOrganizationInput>({
    resolver: zodResolver(updateOrganizationSchema),
    defaultValues: { name: defaultName, slug: defaultSlug },
  });

  const onSubmit = (values: UpdateOrganizationInput) => {
    startTransition(async () => {
      const result = await updateOrganizationAction(organizationId, values);
      if (result.ok) {
        toast.success(result.message ?? "Saved.");
        const nextSlug = result.slug ?? values.slug;
        form.reset({ name: values.name, slug: nextSlug });
        setSlugEdited(false);
        // The slug is part of the URL — follow it when it changes.
        if (nextSlug !== defaultSlug) {
          router.push(`/dashboard/organizations/${nextSlug}/settings`);
        }
        router.refresh();
      } else {
        for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(key as keyof UpdateOrganizationInput, {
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
              <FormLabel>Organization name</FormLabel>
              <FormControl>
                <Input
                  autoComplete="organization"
                  {...field}
                  onChange={(event) => {
                    field.onChange(event);
                    if (!slugEdited) {
                      form.setValue("slug", slugify(event.target.value), {
                        shouldValidate: form.formState.isSubmitted,
                        shouldDirty: true,
                      });
                    }
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="slug"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Slug</FormLabel>
              <FormControl>
                <Input
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  {...field}
                  onChange={(event) => {
                    setSlugEdited(true);
                    field.onChange(slugify(event.target.value));
                  }}
                />
              </FormControl>
              <FormDescription>
                Changing the slug changes this organization&apos;s URL.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" loading={pending} disabled={!form.formState.isDirty}>
          Save changes
        </Button>
      </form>
    </Form>
  );
}
