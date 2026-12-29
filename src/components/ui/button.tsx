import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet disabled:pointer-events-none disabled:opacity-50 cursor-pointer shrink-0",
  {
    variants: {
      variant: {
        default: "bg-violet-solid text-white hover:bg-violet-hover shadow-sm",
        navy: "bg-navy text-white hover:bg-navy-deep shadow-sm",
        secondary:
          "bg-surface text-ink border border-border hover:border-border-strong hover:bg-ivory-soft",
        subtle:
          "bg-violet-soft text-violet-hover hover:bg-[#e5e0ff]",
        ghost:
          "text-ink-secondary hover:bg-surface-subtle hover:text-ink",
        danger:
          "bg-danger text-white hover:bg-[#b91c1c] shadow-sm",
        "danger-outline":
          "bg-surface text-danger-ink border border-[#f3c5c5] hover:bg-danger-bg",
        link: "text-violet-solid underline-offset-4 hover:underline p-0 h-auto",
      },
      size: {
        default: "h-10 px-4 py-2 rounded-[10px]",
        pill: "h-10 px-5 py-2 rounded-full",
        sm: "h-9 px-3 text-xs rounded-[8px]",
        lg: "h-11 px-6 text-[15px] rounded-[12px]",
        "lg-pill": "h-12 px-7 text-[15px] rounded-full",
        icon: "h-10 w-10 rounded-[10px]",
        "icon-sm": "h-9 w-9 rounded-[8px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { buttonVariants };
