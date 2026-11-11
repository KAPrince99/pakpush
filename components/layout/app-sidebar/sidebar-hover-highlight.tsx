export function SidebarHoverHighlight() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute z-0 hidden h-[anchor-size(height,2.5rem)] bg-hover opacity-0 transition-[top,height,opacity] duration-300 ease-out [position-anchor:--sidebar-item] [transition-delay:300ms,300ms,0ms] top-[anchor(top,0px)] right-[anchor(right,0px)] left-[anchor(left,0px)] group-has-[a:hover]/nav:opacity-100 group-has-[a:hover]/nav:[transition-delay:0ms] group-has-[button:hover]/nav:opacity-100 group-has-[button:hover]/nav:[transition-delay:0ms] supports-[anchor-name:none]:block motion-reduce:transition-none"
    />
  );
}
