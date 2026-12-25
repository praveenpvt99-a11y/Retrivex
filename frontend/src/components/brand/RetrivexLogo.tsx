import { cn } from "@/lib/utils";

interface RetrivexLogoProps {
  className?: string;
}

export function RetrivexLogo({ className }: RetrivexLogoProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-8 w-8 shrink-0", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="retrivex-r-stem" x1="8" y1="4" x2="28" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#16A34A" />
          <stop offset="55%" stopColor="#166534" />
          <stop offset="100%" stopColor="#14532D" />
        </linearGradient>
        <linearGradient id="retrivex-r-fold" x1="16" y1="20" x2="29" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22C55E" />
          <stop offset="100%" stopColor="#166534" />
        </linearGradient>
      </defs>
      {/* Left vertical stem + upper loop of stylized R */}
      <path
        d="M7.5 6.5C7.5 5.11929 8.61929 4 10 4H20.2C25.5572 4 29.7 7.98467 29.7 13.05C29.7 16.9242 27.1852 20.1943 23.5882 21.4666L19.6 22.15H13.1V29.1C13.1 30.4807 11.9807 31.6 10.6 31.6H10C8.61929 31.6 7.5 30.4807 7.5 29.1V6.5ZM13.1 9.2V16.95H19.9C22.2472 16.95 24.05 15.2768 24.05 13.075C24.05 10.8732 22.2472 9.2 19.9 9.2H13.1Z"
        fill="url(#retrivex-r-stem)"
      />
      {/* Diagonal flowing leg with folded ribbon highlight */}
      <path
        d="M15.6 21.35L22.35 30.35C22.8788 31.0551 23.7088 31.47 24.5902 31.47H27.78C29.0298 31.47 29.7366 30.0365 28.976 29.045L23.5882 21.4666C22.4673 21.8628 21.2586 22.075 19.95 22.075C18.35 22.075 16.95 21.82 15.6 21.35Z"
        fill="url(#retrivex-r-fold)"
      />
    </svg>
  );
}
