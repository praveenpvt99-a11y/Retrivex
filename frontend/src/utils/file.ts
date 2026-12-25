export const MAX_PDF_SIZE_BYTES = 20 * 1024 * 1024; // 20 MiB
export const MAX_QUESTION_LENGTH = 2000;

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export function validatePdfFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  if (!lowerName.endsWith(".pdf")) {
    return "Only PDF files are supported.";
  }
  if (file.type && file.type !== "application/pdf" && !lowerName.endsWith(".pdf")) {
    return "Only PDF files are supported.";
  }
  if (file.size === 0) {
    return "The selected file is empty.";
  }
  if (file.size > MAX_PDF_SIZE_BYTES) {
    return `File exceeds the maximum allowed size of 20 MB (${formatFileSize(file.size)}).`;
  }
  return null;
}

export function validateQuestion(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return "Please enter a question before sending.";
  }
  if (trimmed.length > MAX_QUESTION_LENGTH) {
    return `Question exceeds the ${MAX_QUESTION_LENGTH}-character limit.`;
  }
  return null;
}
