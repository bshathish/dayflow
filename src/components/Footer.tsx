import { memo } from "react";

export const Footer = memo(function Footer() {
  return (
    <footer className="border-t border-outline-variant">
      <div className="px-6 md:px-10 h-10 flex items-center justify-between font-sans text-xs text-on-surface-variant">
        <span>Dayflow</span>
        <span>Signal over noise.</span>
      </div>
    </footer>
  );
});
