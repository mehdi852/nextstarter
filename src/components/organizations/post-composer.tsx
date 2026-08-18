"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";

import { createPostAction } from "@/app/dashboard/posts/actions";
import {
  createPostSchema,
  type CreatePostInput,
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
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

/**
 * Compose a post. It is attached server-side to the active org (if any) or to
 * the personal account — this component doesn't decide scope, it just reflects
 * the label the server resolved.
 */
export function PostComposer({ contextLabel }: { contextLabel: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const form = useForm<CreatePostInput>({
    resolver: zodResolver(createPostSchema),
    defaultValues: { title: "", content: "" },
  });

  const onSubmit = (values: CreatePostInput) => {
    startTransition(async () => {
      const result = await createPostAction(values);
      if (result.ok) {
        toast.success(result.message ?? "Post created.");
        form.reset({ title: "", content: "" });
        router.refresh();
      } else {
        for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(key as keyof CreatePostInput, { message: messages[0] });
        }
        if (result.message) toast.error(result.message);
      }
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder={`New post in ${contextLabel}`} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Content</FormLabel>
              <FormControl>
                <Textarea
                  rows={3}
                  placeholder="Write something…"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" loading={pending}>
          <Plus /> Add post
        </Button>
      </form>
    </Form>
  );
}
