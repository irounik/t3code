/** Whether the browser tab should offer a Chromium path instead of only the download. */
function previewBrowserPathUnset(path: string | null | undefined): boolean {
  return path == null || path.trim() === "";
}

function previewBrowserSetupMessage(message: string | null | undefined): boolean {
  if (!message) return false;
  return (
    message.includes("installing its headless browser") ||
    message.includes("could not install its headless browser") ||
    message.includes("preview browser path")
  );
}

export function previewBrowserSetupOffered(input: {
  readonly path: string | null | undefined;
  readonly unavailable: string | null | undefined;
  readonly previewReady: boolean;
  readonly dismissed?: boolean;
}): boolean {
  if (previewBrowserSetupMessage(input.unavailable)) return true;
  if (input.dismissed) return false;
  return previewBrowserPathUnset(input.path) && !input.previewReady;
}
