"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { useSession } from "@/lib/auth-client";
import { createOrganizationAction } from "@/app/dashboard/organizations/actions";
import {
  createOrganizationSchema,
  slugify,
  type CreateOrganizationInput,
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

/**
 * Create-organization form. The slug auto-follows the name until the user edits
 * it directly. On success the new org becomes the active org (JWT `update`) and
 * we navigate to it.
 */
export function CreateOrgForm() {
  const router = useRouter();
  const { update } = useSession();
  const [pending, startTransition] = useTransition();
  const [slugEdited, setSlugEdited] = useState(false);

  const form = useForm<CreateOrganizationInput>({
    resolver: zodResolver(createOrganizationSchema),
    defaultValues: { name: "", slug: "" },
  });

  const onSubmit = (values: CreateOrganizationInput) => {
    startTransition(async () => {
      const result = await createOrganizationAction(values);
      if (result.ok) {
        if (result.activeOrg) {
          await update({ activeOrgId: result.activeOrg.id });
        }
        toast.success(result.message ?? "Organization created.");
        router.push(`/dashboard/organizations/${result.slug ?? values.slug}`);
        router.refresh();
      } else {
        for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(key as keyof CreateOrganizationInput, {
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
                  placeholder="Acme Inc."
                  autoComplete="organization"
                  autoFocus
                  {...field}
                  onChange={(event) => {
                    field.onChange(event);
                    if (!slugEdited) {
                      form.setValue("slug", slugify(event.target.value), {
                        shouldValidate: form.formState.isSubmitted,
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
                  placeholder="acme"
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
                Used in URLs and invitations. Lowercase letters, numbers, and
                hyphens.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex items-center gap-3">
          <Button type="submit" loading={pending}>
            Create organization
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.push("/dashboard/organizations")}
          >
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  );
}
