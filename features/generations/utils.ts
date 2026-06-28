export function isGenerationActive(
  status: "pending" | "processing" | "completed" | "failed",
) {
  return status === "pending" || status === "processing";
}

export function getGenerationStatusLabel(
  status: "pending" | "processing" | "completed" | "failed",
) {
  switch (status) {
    case "pending":
      return "Queued";
    case "processing":
      return "Generating";
    case "completed":
      return "Complete";
    case "failed":
      return "Failed";
  }
}
