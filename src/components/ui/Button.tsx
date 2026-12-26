import Link from "next/link";
import { BookTrigger } from "@/components/guided-booking/BookTrigger";
import type { BookingIntent } from "@/lib/booking-routes";
import { type ComponentPropsWithoutRef } from "react";

type ButtonVariant = "primary" | "ghost" | "light" | "dark";
type ButtonSize = "default" | "sm";

interface ButtonBaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Keep the visual treatment fixed while preserving focus affordances. */
  disableHover?: boolean;
}

type ButtonAsButton = ButtonBaseProps &
  ComponentPropsWithoutRef<"button"> & { href?: never };

type ButtonAsLink = ButtonBaseProps &
  ComponentPropsWithoutRef<typeof Link> & { href: string };

type ButtonAsBooking = ButtonBaseProps &
  Omit<ComponentPropsWithoutRef<typeof BookTrigger>, "intent"> & { bookingIntent: BookingIntent; href?: never };

type ButtonProps = ButtonAsButton | ButtonAsLink | ButtonAsBooking;

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "border-[1.5px] border-rose bg-rose text-ink",
  ghost:
    "border-[1.5px] border-rose bg-white text-ink",
  light: "border-[1.5px] border-white bg-white text-ink",
  dark: "border-[1.5px] border-ink bg-ink text-white",
};

const hoverStyles: Record<ButtonVariant, string> = {
  primary: "hover:bg-rose/85",
  ghost: "hover:bg-rose hover:text-ink",
  light: "hover:border-rose hover:bg-rose hover:text-ink",
  dark: "hover:bg-ink/80",
};

const sizeStyles: Record<ButtonSize, string> = {
  default: "px-10 py-[18px]",
  sm: "px-7 py-3",
};

const base =
  "inline-flex items-center justify-center rounded-full font-bold text-[0.6875rem] tracking-[0.2em] uppercase transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50";

export function Button({
  variant = "primary",
  size = "default",
  disableHover = false,
  className = "",
  ...props
}: ButtonProps) {
  const classes = `${base} ${variantStyles[variant]} ${disableHover ? "" : hoverStyles[variant]} ${sizeStyles[size]} ${className}`;

  if ("bookingIntent" in props) {
    const { bookingIntent, ...rest } = props;
    return <BookTrigger intent={bookingIntent} className={classes} {...rest} />;
  }

  if ("href" in props && props.href) {
    const { href, ...rest } = props as ButtonAsLink;
    return <Link href={href} className={classes} {...rest} />;
  }

  return <button className={classes} {...(props as ButtonAsButton)} />;
}
