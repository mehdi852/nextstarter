"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";

import { signOutEverywhereAction } from "@/app/dashboard/actions";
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

/**
 * "Sign out of all devices" — a confirm dialog wrapping the server action. The
 * action bumps the session-invalidation cutoff (so every JWT is rejected) and
 * signs this device out.
 */
export function SignOutEverywhere() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <LogOut /> Sign out of all devices
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Sign out everywhere?</DialogTitle>
          <DialogDescription>
            This signs you out on every device, including this one. You&apos;ll
            need to sign in again.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <form action={signOutEverywhereAction}>
            <Button type="submit" variant="destructive" className="w-full">
              Sign out everywhere
            </Button>
          </form>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
