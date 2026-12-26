import { Zap, Cpu, GraduationCap, CalendarDays, Briefcase, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface CategoryIconProps {
  name?: string | null;
  className?: string;
}

export function CategoryIcon({ name, className }: CategoryIconProps) {
  const iconClass = cn("h-5 w-5", className);
  switch (name) {
    case "zap":
      return <Zap className={iconClass} aria-hidden="true" />;
    case "cpu":
      return <Cpu className={iconClass} aria-hidden="true" />;
    case "graduation-cap":
      return <GraduationCap className={iconClass} aria-hidden="true" />;
    case "calendar-days":
      return <CalendarDays className={iconClass} aria-hidden="true" />;
    case "briefcase":
      return <Briefcase className={iconClass} aria-hidden="true" />;
    default:
      return <Sparkles className={iconClass} aria-hidden="true" />;
  }
}
