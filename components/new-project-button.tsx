import { Button } from "@/components/ui/button";
import { IMAGE_REFERENCE_SESSION_NEW_LABEL } from "@/features/image-reference/constants";
import { studioIcons } from "@/features/studio/components/studio-icons";
import { cn } from "@/lib/utils";

type NewProjectButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "children" | "variant"
>;

export function NewProjectButton({
  className,
  type = "button",
  ...props
}: NewProjectButtonProps) {
  const PlusIcon = studioIcons.plus;

  return (
    <Button
      type={type}
      {...props}
      variant="primary"
      className={cn("gap-2", className)}
    >
      <PlusIcon />
      {IMAGE_REFERENCE_SESSION_NEW_LABEL}
    </Button>
  );
}
