import type { ApplyProfileFormValues } from "@/schemas/apply-ai/profile.schema";

export function createEmptySkill(): ApplyProfileFormValues["skills"][number] {
  return {
    id: crypto.randomUUID(),
    name: "",
    category: "framework",
  };
}

export function createEmptyExperience(): ApplyProfileFormValues["experiences"][number] {
  return {
    id: crypto.randomUUID(),
    company: "",
    title: "",
    location: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
    bullets: "",
  };
}

export function createEmptyProject(): ApplyProfileFormValues["projects"][number] {
  return {
    id: crypto.randomUUID(),
    name: "",
    description: "",
    url: "",
    technologies: "",
    bullets: "",
  };
}

export function createEmptyEducation(): ApplyProfileFormValues["education"][number] {
  return {
    id: crypto.randomUUID(),
    institution: "",
    degree: "",
    field: "",
    startDate: "",
    endDate: "",
  };
}

export function createEmptyCertification(): ApplyProfileFormValues["certifications"][number] {
  return {
    id: crypto.randomUUID(),
    name: "",
    issuer: "",
    issuedOn: "",
    url: "",
  };
}
