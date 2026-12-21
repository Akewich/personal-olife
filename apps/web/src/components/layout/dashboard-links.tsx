'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useTheme } from 'next-themes';
import { ListChecks, Wallet, Repeat2, Search, LogOut, SunMoon, Plus, X, WifiOff, Sun,Moon, Monitor } from 'lucide-react';
import { toast } from 'sonner';
import { th } from '@/i18n/th';
import { signOut } from '@/app/(dashboard)/action';
import { useOnline } from '@/hooks/use-online';
import { Brand } from './brand';
import { Button } from '../ui/button';
import { Spinner } from '../ui/spinner';
import { Alert, AlertDescription } from '../ui/alert';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '../ui/dropdown-menu';
import {
  Sidebar,
  SidebarProvider,
  SidebarContent,
  SidebarHeader,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarInset,
  SidebarTrigger,
  useSidebar,
} from '../ui/sidebar';
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandItem,
  CommandEmpty,
  CommandGroup,
} from '../ui/command';
import { Tooltip, TooltipTrigger, TooltipContent } from '../ui/tooltip';

const routes = [
  { path: '/work', label: th.work, icon: ListChecks },
  { path: '/finance', label: th.finance.title, icon: Wallet },
  { path: '/subscriptions', label: 'Subscription', icon: Repeat2 },
];

function visibleControl(selector: string) {
  return Array.from(document.querySelectorAll<HTMLElement>(selector)).find(
    (node) => node.getClientRects().length > 0,
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <Navigation />
      {children}
    </SidebarProvider>
  );
}

function Navigation() {
  const { setOpenMobile } = useSidebar();
  const path = usePathname();
  const router = useRouter();
  const online = useOnline();
  const { theme, setTheme } = useTheme();
  const [busy, setBusy] = useState(false);
  const [command, setCommand] = useState(false);
  const [canCreate, setCanCreate] = useState(false);
  function showCommands() {
    setOpenMobile(false);
    setCanCreate(!!visibleControl('[data-create]:enabled'));
    setCommand(true);
  }
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'k' &&
        !e.repeat &&
        !document.querySelector('[role=dialog],[role=alertdialog]') &&
        !(e.target as HTMLElement)?.closest?.('input,textarea,[contenteditable]')
      ) {
        e.preventDefault();
        showCommands();
      }
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [setOpenMobile]);
  async function logout() {
    if (busy) return;
    setBusy(true);
    try {
      const result = await signOut();
      if (result.ok) {
        router.replace('/login');
        return;
      }
      toast.error(result.message);
    } catch {
      toast.error(th.requestFailed);
    }
    setBusy(false);
  }
  function choose(action: () => void) {
    setCommand(false);
    requestAnimationFrame(() => requestAnimationFrame(action));
  }
  return (
    <>
      <Sidebar className="border-border">
        <SidebarHeader className="flex-row items-center justify-between px-6 py-7">
          <Brand />
          <Button
            size="icon"
            variant="ghost"
            aria-label="ปิดเมนู"
            className="md:hidden"
            onClick={() => setOpenMobile(false)}
          >
            <X />
          </Button>
        </SidebarHeader>
        <SidebarContent className="px-4">
          <Button
            variant="outline"
            className="mb-4 justify-start bg-card text-muted-foreground"
            onClick={showCommands}
          >
            <Search />
            ค้นหาและคำสั่ง<kbd className="ml-auto text-xs">⌘ K</kbd>
          </Button>
          <nav aria-label={th.finance.navigation}>
            <SidebarMenu className="gap-2">
              {routes.map(({ path: href, label, icon: Icon }) => (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton
                    className="h-12 rounded-xl px-4 text-base"
                    isActive={path === href}
                    asChild
                  >
                    <Link
                      href={href}
                      aria-current={path === href ? 'page' : undefined}
                      onClick={() => setOpenMobile(false)}
                    >
                      <Icon />
                      {label}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </nav>
        </SidebarContent>
        <SidebarFooter className="border-t p-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="justify-start">
                <SunMoon />
                ธีมหน้าจอ
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
                <DropdownMenuRadioItem value="system"><Monitor /> ตามเครื่อง</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="light"><Sun/>สว่าง</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="dark"><Moon/>มืด</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            className="justify-start text-muted-foreground"
            variant="ghost"
            disabled={busy || !online}
            onClick={logout}
          >
            {busy ? <Spinner /> : <LogOut />}
            {th.signOut}
          </Button>
        </SidebarFooter>
      </Sidebar>
      <CommandDialog
        open={command}
        onOpenChange={setCommand}
        title="ค้นหาและคำสั่ง"
        description="เลือกหน้า หรือทำรายการ"
      >
        <CommandInput placeholder="ค้นหาหน้าหรือคำสั่ง…" />
        <CommandList>
          <CommandEmpty>ไม่พบคำสั่ง</CommandEmpty>
          <CommandGroup heading="หน้านี้">
            <CommandItem onSelect={() => choose(() => visibleControl('[data-search]')?.focus())}>
              <Search />
              ค้นหารายการ
            </CommandItem>
            {canCreate && (
              <CommandItem onSelect={() => choose(() => visibleControl('[data-create]')?.click())}>
                <Plus />
                เพิ่มรายการ
              </CommandItem>
            )}
          </CommandGroup>
          <CommandGroup heading="เปิดหน้า">
            {routes.map(({ path, label, icon: Icon }) => (
              <CommandItem key={path} onSelect={() => choose(() => router.push(path))}>
                <Icon />
                {label}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}

export function DashboardMain({ children }: { children: ReactNode }) {
  const online = useOnline();
  return (
    <SidebarInset className="min-w-0">
      <div className="mx-auto w-full max-w-[1240px] px-4 pt-4 pb-12 sm:px-6 lg:px-10">
        <div className="mb-4 flex items-center gap-3">
          <Tooltip>
            <TooltipTrigger asChild>
              <SidebarTrigger className="size-11" />
            </TooltipTrigger>
            <TooltipContent>เปิดหรือปิดเมนู</TooltipContent>
          </Tooltip>
          <div className="md:hidden">
            <Brand />
          </div>
          <span className="hidden text-sm text-muted-foreground md:block">พื้นที่ส่วนตัว</span>
        </div>
        {!online && (
          <Alert className="mb-4">
            <WifiOff />
            <AlertDescription>{th.offline}</AlertDescription>
          </Alert>
        )}
        {children}
      </div>
    </SidebarInset>
  );
}
