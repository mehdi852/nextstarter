"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CircleAlert,
  CircleCheck,
  Info,
  Plus,
  Rocket,
  Search,
  Settings,
  Sparkles,
  TriangleAlert,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { MarketingNavbar } from "@/components/marketing/marketing-navbar";
import { MarketingFooter } from "@/components/marketing/marketing-footer";
import {
  DashboardSidebar,
  DashboardSidebarMobile,
} from "@/components/dashboard/dashboard-sidebar";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Avatar,
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  DataTable,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
  EmptyState,
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Label,
  Pagination,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Radio,
  RadioGroup,
  Select,
  Separator,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Skeleton,
  Spinner,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  toast,
  Tooltip,
  type DataTableColumn,
} from "@/components/ui";

const DEMO_USER = { name: "Ava Reyes", email: "ava@acme.io", image: null };

// -- Layout helpers -----------------------------------------------------------

function Section({
  index,
  title,
  description,
  children,
}: {
  index: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="scroll-mt-24 space-y-6">
      <div className="border-b pb-4">
        <p className="eyebrow text-primary">{index}</p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h2>
        {description ? (
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function Panel({
  label,
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("rounded-xl border bg-card p-6", className)}>
      {label ? (
        <p className="eyebrow mb-4 text-muted-foreground/70">{label}</p>
      ) : null}
      {children}
    </div>
  );
}

// -- Token data ---------------------------------------------------------------

const SEMANTIC_TOKENS = [
  ["background", "bg-background border"],
  ["foreground", "bg-foreground"],
  ["card", "bg-card border"],
  ["primary", "bg-primary"],
  ["secondary", "bg-secondary"],
  ["muted", "bg-muted"],
  ["accent", "bg-accent"],
  ["destructive", "bg-destructive"],
  ["success", "bg-success"],
  ["warning", "bg-warning"],
  ["info", "bg-info"],
  ["border", "bg-border"],
] as const;

const BRAND_RAMP = [
  "bg-brand-50",
  "bg-brand-100",
  "bg-brand-200",
  "bg-brand-300",
  "bg-brand-400",
  "bg-brand-500",
  "bg-brand-600",
  "bg-brand-700",
  "bg-brand-800",
  "bg-brand-900",
  "bg-brand-950",
];

// -- Form demo (react-hook-form + zod) ---------------------------------------

const profileSchema = z.object({
  name: z.string().min(2, "Use at least 2 characters."),
  email: z.email("Enter a valid email address."),
  bio: z.string().max(160, "Keep your bio under 160 characters.").optional(),
  terms: z.boolean().refine((v) => v === true, {
    message: "Please accept the terms to continue.",
  }),
});
type ProfileValues = z.infer<typeof profileSchema>;

function ProfileFormDemo() {
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", email: "", bio: "", terms: false },
  });

  const onSubmit = async (values: ProfileValues) => {
    await new Promise((resolve) => setTimeout(resolve, 700));
    toast.success("Profile saved", {
      description: `Signed off by ${values.name}.`,
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="max-w-md space-y-5">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="Ada Lovelace" autoComplete="name" {...field} />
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
                  placeholder="you@example.com"
                  autoComplete="email"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                We&apos;ll only use this for account notifications.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="bio"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Bio</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="A sentence or two about yourself."
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="terms"
          render={({ field }) => (
            <FormItem>
              <Checkbox
                id="sg-terms"
                label="I accept the terms of service and privacy policy"
                checked={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                name={field.name}
              />
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex gap-3">
          <Button type="submit" loading={form.formState.isSubmitting}>
            Save changes
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => form.reset()}
          >
            Reset
          </Button>
        </div>
      </form>
    </Form>
  );
}

// -- Data table demo ----------------------------------------------------------

type Member = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: "active" | "invited" | "suspended";
  mrr: number;
};

const MEMBERS: Member[] = [
  { id: "1", name: "Ava Reyes", email: "ava@acme.io", role: "Owner", status: "active", mrr: 99 },
  { id: "2", name: "Milo Chen", email: "milo@acme.io", role: "Admin", status: "active", mrr: 49 },
  { id: "3", name: "Priya Nair", email: "priya@acme.io", role: "Member", status: "invited", mrr: 0 },
  { id: "4", name: "Tomás Ruiz", email: "tomas@acme.io", role: "Member", status: "active", mrr: 29 },
  { id: "5", name: "Yuki Tanaka", email: "yuki@acme.io", role: "Admin", status: "suspended", mrr: 49 },
  { id: "6", name: "Nadia Ahmed", email: "nadia@acme.io", role: "Member", status: "active", mrr: 29 },
  { id: "7", name: "Leo Rossi", email: "leo@acme.io", role: "Member", status: "invited", mrr: 0 },
  { id: "8", name: "Grace Okoro", email: "grace@acme.io", role: "Admin", status: "active", mrr: 99 },
  { id: "9", name: "Sven Berg", email: "sven@acme.io", role: "Member", status: "active", mrr: 29 },
  { id: "10", name: "Mei Lin", email: "mei@acme.io", role: "Member", status: "active", mrr: 49 },
  { id: "11", name: "Omar Haddad", email: "omar@acme.io", role: "Member", status: "suspended", mrr: 0 },
  { id: "12", name: "Zoe Novak", email: "zoe@acme.io", role: "Member", status: "active", mrr: 29 },
];

const STATUS_VARIANT: Record<Member["status"], "success" | "info" | "secondary"> = {
  active: "success",
  invited: "info",
  suspended: "secondary",
};

const memberColumns: DataTableColumn<Member>[] = [
  {
    id: "name",
    header: "Member",
    accessor: (r) => r.name,
    sortable: true,
    cell: (r) => (
      <div className="flex items-center gap-2.5">
        <Avatar size="xs" name={r.name} />
        <div className="leading-tight">
          <div className="font-medium text-foreground">{r.name}</div>
          <div className="text-xs text-muted-foreground">{r.email}</div>
        </div>
      </div>
    ),
  },
  { id: "role", header: "Role", accessor: (r) => r.role, sortable: true },
  {
    id: "status",
    header: "Status",
    accessor: (r) => r.status,
    cell: (r) => <Badge variant={STATUS_VARIANT[r.status]}>{r.status}</Badge>,
  },
  {
    id: "mrr",
    header: "MRR",
    accessor: (r) => r.mrr,
    sortable: true,
    align: "right",
    cell: (r) => <span className="tabular-nums">${r.mrr}</span>,
  },
];

// -- Page ---------------------------------------------------------------------

export function StyleguideClient() {
  const [page, setPage] = useState(1);
  const [switchOn, setSwitchOn] = useState(true);

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-3">
            <Logo />
            <Badge variant="brand">Style guide</Badge>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl space-y-20 px-5 py-16">
        <div>
          <p className="eyebrow text-primary">Design system</p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            Warm ink &amp; iris
          </h1>
          <p className="mt-3 max-w-2xl text-base text-muted-foreground">
            The NextStarter component library and design tokens. Toggle the theme
            in the header to verify every component in light and dark. This page
            is hidden and used only for QA.
          </p>
        </div>

        {/* Tokens */}
        <Section
          index="01 · Foundations"
          title="Design tokens"
          description="Warm, subtly-tinted neutrals paired with an electric iris accent used with restraint. Colors are OKLCH and theme-reactive."
        >
          <Panel label="Semantic colors">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {SEMANTIC_TOKENS.map(([name, cls]) => (
                <div key={name} className="flex items-center gap-3">
                  <div className={cn("size-10 rounded-lg shadow-xs", cls)} />
                  <span className="font-mono text-xs text-muted-foreground">
                    {name}
                  </span>
                </div>
              ))}
            </div>
          </Panel>
          <Panel label="Brand ramp — iris">
            <div className="flex overflow-hidden rounded-lg">
              {BRAND_RAMP.map((cls) => (
                <div key={cls} className={cn("h-12 flex-1", cls)} />
              ))}
            </div>
          </Panel>
          <div className="grid gap-4 md:grid-cols-2">
            <Panel label="Typography">
              <div className="space-y-3">
                <p className="font-display text-3xl font-semibold tracking-tight">
                  Display · Bricolage Grotesque
                </p>
                <p className="text-base">
                  Body · Geist Sans — the quick brown fox jumps over the lazy dog.
                </p>
                <p className="font-mono text-sm text-muted-foreground">
                  Mono · Geist Mono — const ship = () =&gt; true;
                </p>
                <p className="eyebrow text-muted-foreground">
                  Eyebrow · tracked mono label
                </p>
              </div>
            </Panel>
            <Panel label="Radius & shadow">
              <div className="flex flex-wrap items-end gap-4">
                {(["rounded-sm", "rounded-md", "rounded-lg", "rounded-xl"] as const).map(
                  (r) => (
                    <div key={r} className="space-y-2 text-center">
                      <div className={cn("size-16 border bg-card shadow-md", r)} />
                      <span className="font-mono text-[0.625rem] text-muted-foreground">
                        {r}
                      </span>
                    </div>
                  ),
                )}
                {(["shadow-sm", "shadow-lg", "shadow-xl"] as const).map((s) => (
                  <div key={s} className="space-y-2 text-center">
                    <div className={cn("size-16 rounded-xl bg-card", s)} />
                    <span className="font-mono text-[0.625rem] text-muted-foreground">
                      {s}
                    </span>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </Section>

        {/* Buttons */}
        <Section index="02 · Primitives" title="Buttons">
          <Panel label="Variants">
            <div className="flex flex-wrap items-center gap-3">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Destructive</Button>
              <Button variant="link">Link</Button>
            </div>
          </Panel>
          <div className="grid gap-4 md:grid-cols-2">
            <Panel label="Sizes">
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm">Small</Button>
                <Button>Default</Button>
                <Button size="lg">Large</Button>
                <Button size="icon" aria-label="Add">
                  <Plus />
                </Button>
              </div>
            </Panel>
            <Panel label="States & icons">
              <div className="flex flex-wrap items-center gap-3">
                <Button loading>Saving</Button>
                <Button disabled>Disabled</Button>
                <Button variant="outline">
                  <Rocket />
                  With icon
                </Button>
              </div>
            </Panel>
          </div>
        </Section>

        {/* Badges */}
        <Section index="03 · Primitives" title="Badges">
          <Panel>
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge>Default</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="outline">Outline</Badge>
              <Badge variant="brand">Brand</Badge>
              <Badge variant="success">
                <CircleCheck />
                Active
              </Badge>
              <Badge variant="warning">Trial</Badge>
              <Badge variant="destructive">Past due</Badge>
              <Badge variant="info">Beta</Badge>
            </div>
          </Panel>
        </Section>

        {/* Form controls */}
        <Section
          index="04 · Forms"
          title="Form controls"
          description="Accessible, keyboard-operable inputs. Native under the hood where it matters, styled with appearance-none."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Panel label="Text inputs">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="sg-email">Email</Label>
                  <Input id="sg-email" type="email" placeholder="you@example.com" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sg-invalid">Invalid state</Label>
                  <Input id="sg-invalid" defaultValue="not-an-email" aria-invalid />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sg-disabled">Disabled</Label>
                  <Input id="sg-disabled" placeholder="Disabled" disabled />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sg-select">Plan</Label>
                  <Select id="sg-select" defaultValue="pro">
                    <option value="free">Free</option>
                    <option value="pro">Pro</option>
                    <option value="team">Team</option>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sg-textarea">Message</Label>
                  <Textarea id="sg-textarea" placeholder="Type your message…" />
                </div>
              </div>
            </Panel>
            <Panel label="Selection controls">
              <div className="space-y-6">
                <div className="space-y-3">
                  <Checkbox label="Email me about product updates" defaultChecked id="c1" />
                  <Checkbox label="Subscribe to the newsletter" id="c2" />
                  <Checkbox label="Disabled option" disabled id="c3" />
                </div>
                <Separator />
                <RadioGroup defaultValue="monthly" aria-label="Billing period">
                  <Radio value="monthly" label="Monthly billing" />
                  <Radio value="annual" label="Annual billing (save 20%)" />
                  <Radio value="lifetime" label="Lifetime" disabled />
                </RadioGroup>
                <Separator />
                <div className="flex flex-col gap-3">
                  <Switch
                    label="Enable two-factor auth"
                    checked={switchOn}
                    onChange={(e) => setSwitchOn(e.target.checked)}
                  />
                  <Switch label="Marketing emails" defaultChecked={false} />
                </div>
              </div>
            </Panel>
          </div>
        </Section>

        {/* Form system */}
        <Section
          index="05 · Forms"
          title="Form system"
          description="react-hook-form + zod with wired ARIA and inline field errors. Submit with an invalid field to see validation."
        >
          <Panel>
            <ProfileFormDemo />
          </Panel>
        </Section>

        {/* Cards */}
        <Section index="06 · Layout" title="Cards">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Team plan</CardTitle>
                <CardDescription>
                  For growing teams that need collaboration.
                </CardDescription>
                <CardAction>
                  <Badge variant="brand">Popular</Badge>
                </CardAction>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tracking-tight">
                  $49
                  <span className="text-base font-normal text-muted-foreground">
                    /mo
                  </span>
                </p>
              </CardContent>
              <CardFooter>
                <Button className="w-full">Upgrade</Button>
              </CardFooter>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Usage this month</CardTitle>
                <CardDescription>Across all projects.</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                <div>
                  <p className="eyebrow text-muted-foreground">Requests</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">128,540</p>
                </div>
                <div>
                  <p className="eyebrow text-muted-foreground">Seats</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">12 / 20</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </Section>

        {/* Alerts */}
        <Section index="07 · Feedback" title="Alerts">
          <div className="grid gap-3 md:grid-cols-2">
            <Alert icon={<Info />}>
              <AlertTitle>Heads up</AlertTitle>
              <AlertDescription>Verify your email to unlock all features.</AlertDescription>
            </Alert>
            <Alert variant="success" icon={<CircleCheck />}>
              <AlertTitle>Payment received</AlertTitle>
              <AlertDescription>Your subscription is now active.</AlertDescription>
            </Alert>
            <Alert variant="warning" icon={<TriangleAlert />}>
              <AlertTitle>Trial ending soon</AlertTitle>
              <AlertDescription>3 days left on your free trial.</AlertDescription>
            </Alert>
            <Alert variant="destructive" icon={<CircleAlert />}>
              <AlertTitle>Payment failed</AlertTitle>
              <AlertDescription>Update your payment method to continue.</AlertDescription>
            </Alert>
          </div>
        </Section>

        {/* Feedback */}
        <Section index="08 · Feedback" title="Toasts, loading & empty states">
          <Panel label="Toasts">
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={() => toast("Copied to clipboard")}>
                Default
              </Button>
              <Button
                variant="outline"
                onClick={() => toast.success("Changes saved")}
              >
                Success
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  toast.error("Something went wrong", {
                    description: "Please try again in a moment.",
                  })
                }
              >
                Error
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  toast.info("Invite sent", {
                    action: { label: "Undo", onClick: () => toast("Undone") },
                  })
                }
              >
                With action
              </Button>
            </div>
          </Panel>
          <div className="grid gap-4 md:grid-cols-2">
            <Panel label="Loading">
              <div className="flex items-center gap-6">
                <Spinner className="size-5 text-primary" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            </Panel>
            <Panel label="Empty state" className="p-0">
              <EmptyState
                className="border-0"
                icon={<Users />}
                title="No members yet"
                description="Invite teammates to collaborate on this workspace."
                action={
                  <Button size="sm">
                    <Plus />
                    Invite people
                  </Button>
                }
              />
            </Panel>
          </div>
        </Section>

        {/* Overlays */}
        <Section
          index="09 · Overlays"
          title="Dialogs, sheets, popovers & menus"
          description="Radix-free overlays with focus trapping, scroll lock, keyboard support and animated presence."
        >
          <Panel>
            <div className="flex flex-wrap gap-3">
              <Dialog>
                <DialogTrigger asChild>
                  <Button>Open dialog</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Delete project</DialogTitle>
                    <DialogDescription>
                      This permanently deletes the project and all of its data.
                      This action cannot be undone.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant="ghost">Cancel</Button>
                    </DialogClose>
                    <DialogClose asChild>
                      <Button
                        variant="destructive"
                        onClick={() => toast.success("Project deleted")}
                      >
                        Delete
                      </Button>
                    </DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline">Open sheet</Button>
                </SheetTrigger>
                <SheetContent side="right">
                  <SheetHeader>
                    <SheetTitle>Edit profile</SheetTitle>
                    <SheetDescription>
                      Make changes to your profile here.
                    </SheetDescription>
                  </SheetHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="sheet-name">Name</Label>
                      <Input id="sheet-name" defaultValue="Ava Reyes" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="sheet-role">Role</Label>
                      <Select id="sheet-role" defaultValue="admin">
                        <option value="owner">Owner</option>
                        <option value="admin">Admin</option>
                        <option value="member">Member</option>
                      </Select>
                    </div>
                  </div>
                  <SheetFooter>
                    <SheetClose asChild>
                      <Button onClick={() => toast.success("Saved")}>Save</Button>
                    </SheetClose>
                  </SheetFooter>
                </SheetContent>
              </Sheet>

              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline">Open popover</Button>
                </PopoverTrigger>
                <PopoverContent className="w-72">
                  <p className="font-medium">Share link</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Anyone with the link can view this project.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Input readOnly value="nxst.app/p/9f2a" className="h-8" />
                    <Button size="sm" onClick={() => toast("Link copied")}>
                      Copy
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">Open menu</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="min-w-52">
                  <DropdownMenuLabel>My account</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => toast("Profile")}>
                    <Settings />
                    Settings
                    <DropdownMenuShortcut>⌘,</DropdownMenuShortcut>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => toast("New project")}>
                    <Plus />
                    New project
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive onSelect={() => toast.error("Signed out")}>
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Tooltip content="Ship it 🚀">
                <Button variant="outline" size="icon" aria-label="Info">
                  <Sparkles />
                </Button>
              </Tooltip>
            </div>
          </Panel>
        </Section>

        {/* Tabs */}
        <Section index="10 · Navigation" title="Tabs">
          <Panel>
            <Tabs defaultValue="overview">
              <TabsList>
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="analytics">Analytics</TabsTrigger>
                <TabsTrigger value="reports">Reports</TabsTrigger>
              </TabsList>
              <TabsContent value="overview" className="pt-4 text-sm text-muted-foreground">
                A high-level snapshot of your workspace activity.
              </TabsContent>
              <TabsContent value="analytics" className="pt-4 text-sm text-muted-foreground">
                Deep-dive charts and conversion funnels.
              </TabsContent>
              <TabsContent value="reports" className="pt-4 text-sm text-muted-foreground">
                Scheduled exports and shared reports.
              </TabsContent>
            </Tabs>
          </Panel>
        </Section>

        {/* Data display */}
        <Section index="11 · Data" title="Avatars, tables & pagination">
          <Panel label="Avatars">
            <div className="flex items-center gap-4">
              <Avatar size="xs" name="Ava Reyes" />
              <Avatar size="sm" name="Milo Chen" />
              <Avatar name="Priya Nair" />
              <Avatar size="lg" name="Tomás Ruiz" />
              <Avatar
                size="xl"
                name="Broken Image"
                src="https://invalid.example/none.png"
              />
            </div>
          </Panel>
          <Panel label="Table">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">INV-2401</TableCell>
                  <TableCell>
                    <Badge variant="success">Paid</Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">$99.00</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">INV-2402</TableCell>
                  <TableCell>
                    <Badge variant="warning">Pending</Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">$49.00</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">INV-2403</TableCell>
                  <TableCell>
                    <Badge variant="destructive">Failed</Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">$29.00</TableCell>
                </TableRow>
              </TableBody>
            </Table>
            <div className="mt-4 flex justify-center">
              <Pagination page={page} pageCount={8} onPageChange={setPage} />
            </div>
          </Panel>
          <Panel label="DataTable — sortable, filterable, paginated">
            <DataTable
              columns={memberColumns}
              data={MEMBERS}
              getRowId={(r) => r.id}
              pageSize={5}
              searchPlaceholder="Search members…"
            />
          </Panel>
        </Section>

        {/* Navigation shells */}
        <Section
          index="12 · Shells"
          title="Navigation shells"
          description="Composable marketing and app-frame navigation, wired to the design system. Later phases mount these around real content."
        >
          <Panel label="Marketing navbar" className="overflow-hidden p-0">
            <div className="relative">
              <MarketingNavbar />
              <div className="p-8 text-sm text-muted-foreground">
                Page content sits below the sticky navbar.
              </div>
            </div>
          </Panel>

          <Panel label="Dashboard sidebar" className="p-0">
            <div className="flex h-[460px] overflow-hidden rounded-xl">
              <DashboardSidebar
                user={DEMO_USER}
                onSignOut={() => toast("Signed out")}
              />
              <div className="flex flex-1 flex-col">
                <div className="flex h-16 items-center gap-3 border-b px-5">
                  <DashboardSidebarMobile
                    user={DEMO_USER}
                    onSignOut={() => toast("Signed out")}
                  />
                  <Search className="size-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Search…</span>
                </div>
                <div className="flex-1 p-6">
                  <h3 className="font-display text-xl font-semibold tracking-tight">
                    Overview
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Resize the window to reveal the mobile menu trigger.
                  </p>
                </div>
              </div>
            </div>
          </Panel>

          <Panel label="Admin sidebar" className="p-0">
            <div className="flex h-[460px] overflow-hidden rounded-xl">
              <AdminSidebar user={DEMO_USER} onSignOut={() => toast("Signed out")} />
              <div className="flex-1 p-6">
                <h3 className="font-display text-xl font-semibold tracking-tight">
                  Admin overview
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Platform-wide controls, gated to the ADMIN role.
                </p>
              </div>
            </div>
          </Panel>

          <Panel label="Marketing footer" className="overflow-hidden p-0">
            <MarketingFooter />
          </Panel>
        </Section>
      </main>
    </div>
  );
}
