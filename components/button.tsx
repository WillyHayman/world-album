import type { ComponentProps } from "react";

const looks = {
  primary: "bg-red text-white enabled:hover:bg-red-dark",
  secondary: "border-2 border-current enabled:hover:bg-panel",
};

type Props = ComponentProps<"button"> & { look?: keyof typeof looks };

export function Button({ look = "primary", className = "", ...props }: Props) {
  return (
    <button
      type="button"
      className={`min-h-11 rounded-[10px] px-5 py-2 font-semibold transition-colors disabled:opacity-45 ${looks[look]} ${className}`}
      {...props}
    />
  );
}
