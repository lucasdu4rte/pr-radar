import { type RefObject, useLayoutEffect } from "react"

/**
 * Keeps a sticky element reaching the bottom of its `data-scroll-container`.
 * The space left depends on how far the container is scrolled and on what sits
 * above the element, so a fixed height is either cut off or leaves a gap.
 */
export function useFillScrollContainer(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const element = ref.current
    const container = element?.closest<HTMLElement>("[data-scroll-container]")
    if (!element || !container) return

    const fit = () => {
      const available = container.getBoundingClientRect().bottom - element.getBoundingClientRect().top
      element.style.maxHeight = `${Math.max(0, available)}px`
    }

    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(container)
    for (const child of container.children) observer.observe(child)
    container.addEventListener("scroll", fit, { passive: true })
    return () => {
      observer.disconnect()
      container.removeEventListener("scroll", fit)
    }
  }, [ref])
}
