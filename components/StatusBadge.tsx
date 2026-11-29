"use client";

import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { OrderStatus } from "@/lib/types";

interface StatusBadgeProps {
  status: OrderStatus;
  size?: "sm" | "md";
}

const STATUS_STYLE: Record<
  OrderStatus,
  {
    classes: string;
    Icon: typeof Clock;
  }
> = {
  pending: {
    classes: "border-amber-400/25 bg-amber-400/10 text-amber-300",
    Icon: Clock,
  },
  paid: {
    classes: "border-brand/30 bg-brand/10 text-brand",
    Icon: CheckCircle2,
  },
  expired: {
    classes: "border-rose-400/25 bg-rose-400/10 text-rose-300",
    Icon: XCircle,
  },
};

export function StatusBadge({ status, size = "sm" }: StatusBadgeProps) {
  const { t } = useLanguage();
  const { classes, Icon } = STATUS_STYLE[status];
  const label = t.status[status];
  const sizing =
    size === "md"
      ? "px-3 py-1 text-xs gap-1.5"
      : "px-2.5 py-0.5 text-[11px] gap-1.5";

  return (
    <span
      className={`inline-flex items-center rounded-full border font-mono font-medium ${classes} ${sizing}`}
    >
      <Icon className={size === "md" ? "h-3.5 w-3.5" : "h-3 w-3"} />
      {label}
    </span>
  );
}
