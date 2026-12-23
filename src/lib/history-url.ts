export function sanitizeHistoryUrl(input: string): string {
  try {
    const url = new URL(input);
    url.search = "";
    url.hash = "";
    url.username = "";
    url.password = "";
    return url.href;
  } catch {
    return "";
  }
}
