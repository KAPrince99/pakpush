import type { ApplyResumeFormValues } from "@/schemas/apply-ai/profile.schema";

export function createEmptySkill(): ApplyResumeFormValues["skills"][number] {
  return {
    id: crypto.randomUUID(),
    name: "",
    category: "language",
  };
}

export function createEmptyExperience(): ApplyResumeFormValues["experiences"][number] {
  return {
    id: crypto.randomUUID(),
    company: "",
    title: "",
    location: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
    bulletsText: "",
  };
}

export function createEmptyProject(): ApplyResumeFormValues["projects"][number] {
  return {
    id: crypto.randomUUID(),
    name: "",
    description: "",
    technologiesText: "",
    bulletsText: "",
  };
}

export function createEmptyEducation(): ApplyResumeFormValues["education"][number] {
  return {
    id: crypto.randomUUID(),
    institution: "",
    degree: "",
    field: "",
    startDate: "",
    endDate: "",
  };
}

export function createEmptyCertification(): ApplyResumeFormValues["certifications"][number] {
  return {
    id: crypto.randomUUID(),
    name: "",
    issuer: "",
    issuedOn: "",
  };
}
