export default function Sparkle({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path d="M12 2c0 6.3 3.7 10 10 10-6.3 0-10 3.7-10 10 0-6.3-3.7-10-10-10 6.3 0 10-3.7 10-10Z" />
    </svg>
  );
}
