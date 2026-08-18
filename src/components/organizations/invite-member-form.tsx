"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";

import { inviteMemberAction } from "@/app/dashboard/organizations/actions";
import {
  inviteMemberSchema,
  orgRoleLabel,
  ASSIGNABLE_ORG_ROLES,
  type InviteMemberInput,
} from "@/lib/validations/organization";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

/**
 * Invite-by-email form (ADMIN/OWNER). Sends an invitation with a token; the
 * email degrades to a console log when `RESEND_API_KEY` is blank (dev).
 */
export function InviteMemberForm({ organizationId }: { organizationId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const form = useForm<InviteMemberInput>({
    resolver: zodResolver(inviteMemberSchema),
    defaultValues: { email: "", role: "MEMBER" },
  });

  const onSubmit = (values: InviteMemberInput) => {
    startTransition(async () => {
      const result = await inviteMemberAction(organizationId, values);
      if (result.ok) {
        toast.success(result.message ?? "Invitation sent.");
        form.reset({ email: "", role: "MEMBER" });
        router.refresh();
      } else {
        for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(key as keyof InviteMemberInput, { message: messages[0] });
        }
        if (result.message) toast.error(result.message);
      }
    });
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-4 sm:flex-row sm:items-start"
      >
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem className="flex-1">
              <FormLabel>Email address</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="off"
                  placeholder="teammate@example.com"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem className="sm:w-40">
              <FormLabel>Role</FormLabel>
              <FormControl>
                <Select {...field}>
                  {ASSIGNABLE_ORG_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {orgRoleLabel(role)}
                    </option>
                  ))}
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="sm:pt-[1.625rem]">
          <Button type="submit" loading={pending} className="w-full sm:w-auto">
            <Send /> Send invite
          </Button>
        </div>
      </form>
    </Form>
  );
}
