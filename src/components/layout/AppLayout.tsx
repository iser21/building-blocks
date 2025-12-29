import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { Header } from "./Header";
import { StatusBar } from "./StatusBar";
import { ThemeProvider } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

interface AppLayoutProps {
  children: ReactNode;
  className?: string;
}

export function AppLayout({ children, className }: AppLayoutProps) {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="forensics-theme">
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-background">
          <AppSidebar />
          <SidebarInset className="flex flex-col flex-1">
            <Header />
            <main className={cn("flex-1 overflow-auto p-6", className)}>
              {children}
            </main>
            <StatusBar />
          </SidebarInset>
        </div>
      </SidebarProvider>
    </ThemeProvider>
  );
}
