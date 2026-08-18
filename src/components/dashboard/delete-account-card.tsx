"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";

import {
  CONFIRM_DELETE_PHRASE,
  deleteAccountSchema,
  type DeleteAccountInput,
} from "@/lib/validations/account";
import { deleteAccountAction } from "@/app/dashboard/actions";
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
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";

export function DeleteAccountCard({ hasPassword }: { hasPassword: boolean }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const form = useForm<DeleteAccountInput>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: { confirmation: "", password: "" },
  });

  // Local mirror of the confirmation field (avoids RHF's non-memoizable
  // `watch()`, which the React Compiler flags).
  const [confirmText, setConfirmText] = useState("");
  const canDelete = confirmText === CONFIRM_DELETE_PHRASE;

  const onSubmit = (values: DeleteAccountInput) => {
    startTransition(async () => {
      // On success the action signs out + redirects (throws); we only get a
      // value back on failure.
      const result = await deleteAccountAction(values);
      if (result && !result.ok) {
        for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(key as keyof DeleteAccountInput, {
            message: messages[0],
          });
        }
        if (result.message) toast.error(result.message);
      }
    });
  };

  return (
    <div className="rounded-xl border border-destructive/30 bg-destructive/5">
      <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold text-foreground">
            Delete account
          </h3>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">
            Permanently delete your account and all associated data. This cannot
            be undone.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive" className="shrink-0">
              <Trash2 /> Delete account
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Delete your account</DialogTitle>
              <DialogDescription>
                This permanently deletes your account, profile, and personal
                data, and cancels any active subscription. This action cannot be
                undone.
              </DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="confirmation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Type <span className="font-mono">{CONFIRM_DELETE_PHRASE}</span>{" "}
                        to confirm
                      </FormLabel>
                      <FormControl>
                        <Input
                          autoComplete="off"
                          autoCapitalize="off"
                          spellCheck={false}
                          placeholder={CONFIRM_DELETE_PHRASE}
                          {...field}
                          onChange={(event) => {
                            field.onChange(event);
                            setConfirmText(event.target.value);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {hasPassword ? (
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            autoComplete="current-password"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : null}

                <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="ghost">
                      Cancel
                    </Button>
                  </DialogClose>
                  <Button
                    type="submit"
                    variant="destructive"
                    loading={pending}
                    disabled={!canDelete}
                  >
                    Delete account
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
