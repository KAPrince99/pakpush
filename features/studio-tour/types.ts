export type StudioTourWelcomeContent = {
  title: string;
  tagline: string;
  body: string;
  imageSrc: string;
  imageAlt: string;
  capabilitiesTitle: string;
  capabilities: readonly string[];
  actionLabel: string;
};

export type StudioTourCompletionContent = {
  title: string;
};

export type StudioTourSpotlightContent = {
  title: string;
  body: string;
  actionLabel?: string;
};

export type StudioTourSpotlightStepConfig = StudioTourSpotlightContent & {
  targetId: string;
  preferSide?: boolean;
};
