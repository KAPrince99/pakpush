import {
  ArrowRight,
  Glasses,
  Image,
  Plus,
  Shirt,
  Sparkles,
  User,
  type LucideIcon,
} from "lucide-react";

function studioIcon(Icon: LucideIcon, className: string, strokeWidth = 1.5) {
  function IconComponent() {
    return (
      <Icon
        aria-hidden="true"
        className={className}
        strokeWidth={strokeWidth}
      />
    );
  }

  return IconComponent;
}

export const studioIcons = {
  user: studioIcon(User, "h-6 w-6"),
  glasses: studioIcon(Glasses, "h-6 w-6"),
  shirt: studioIcon(Shirt, "h-6 w-6"),
  sparkles: studioIcon(Sparkles, "h-6 w-6"),
  image: studioIcon(Image, "h-8 w-8"),
  arrowRight: studioIcon(ArrowRight, "h-4 w-4", 2),
  plus: studioIcon(Plus, "h-5 w-5", 2),
};
