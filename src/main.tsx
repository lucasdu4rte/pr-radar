import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ThemeProvider } from "next-themes"

import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"

import { RadarApp } from "@/components/radar/radar-app"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { routeLinksToBrowser } from "@/lib/native/external"

import "./styles.css"

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true } } })

/** By default only `visibilitychange` refetches, which never fires when the window stays visible next to the browser. */
focusManager.setEventListener((handleFocus) => {
  const refetch = () => handleFocus()
  window.addEventListener("visibilitychange", refetch)
  window.addEventListener("focus", refetch)
  return () => {
    window.removeEventListener("visibilitychange", refetch)
    window.removeEventListener("focus", refetch)
  }
})

routeLinksToBrowser()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <RadarApp />
        </TooltipProvider>
      </QueryClientProvider>
      <Toaster position="bottom-center" />
    </ThemeProvider>
  </StrictMode>,
)
