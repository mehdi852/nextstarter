"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheckBig, Send } from "lucide-react";

import {
  contactFormSchema,
  CONTACT_MESSAGE_MAX,
  type ContactFormInput,
} from "@/lib/validations/contact";
import { submitContactAction } from "./actions";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

/**
 * Public contact form (Client Component). Validates with react-hook-form + zod,
 * submits through the `submitContactAction` Server Action, and shows an inline
 * confirmation on success. Includes an off-screen honeypot (`company`) that real
 * users never see — the action silently drops any submission that fills it.
 */
export function ContactForm({
  defaultName = "",
  defaultEmail = "",
}: {
  defaultName?: string;
  defaultEmail?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [company, setCompany] = useState(""); // honeypot

  const form = useForm<ContactFormInput>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: defaultName,
      email: defaultEmail,
      subject: "",
      message: "",
    },
  });

  const onSubmit = (values: ContactFormInput) => {
    startTransition(async () => {
      const result = await submitContactAction({ ...values, company });
      if (result.ok) {
        setSentTo(values.email);
        form.reset({
          name: defaultName,
          email: defaultEmail,
          subject: "",
          message: "",
        });
        setCompany("");
      } else {
        for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (messages?.[0]) {
            form.setError(key as keyof ContactFormInput, { message: messages[0] });
          }
        }
        if (result.message) toast.error(result.message);
      }
    });
  };

  if (sentTo) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl border bg-card p-8 text-center shadow-sm">
        <span className="flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
          <CircleCheckBig className="size-6" aria-hidden="true" />
        </span>
        <div className="space-y-1.5">
          <h2 className="font-display text-xl font-semibold tracking-tight">
            Message sent
          </h2>
          <p className="text-sm text-muted-foreground text-pretty">
            Thanks for reaching out. We&apos;ve sent a confirmation to{" "}
            <span className="font-medium text-foreground">{sentTo}</span> and a
            member of our team will reply, usually within one business day.
          </p>
        </div>
        <Button variant="outline" onClick={() => setSentTo(null)}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
      >
        {/* Honeypot: off-screen, not announced, never tab-focused. */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: "-9999px",
            width: 1,
            height: 1,
            overflow: "hidden",
          }}
        >
          <label htmlFor="contact-company">Company (leave this field blank)</label>
          <input
            id="contact-company"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="name"
                    placeholder="Ada Lovelace"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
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
        </div>

        <FormField
          control={form.control}
          name="subject"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Subject</FormLabel>
              <FormControl>
                <Input placeholder="How can we help?" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Message</FormLabel>
              <FormControl>
                <Textarea
                  rows={6}
                  maxLength={CONTACT_MESSAGE_MAX}
                  placeholder="Tell us a little about what you need…"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            By submitting, you agree to our{" "}
            <Link
              href="/privacy"
              className="underline underline-offset-2 hover:text-foreground"
            >
              Privacy Policy
            </Link>
            .
          </p>
          <Button type="submit" loading={pending} className="w-full sm:w-auto">
            <Send /> Send message
          </Button>
        </div>
      </form>
    </Form>
  );
}
