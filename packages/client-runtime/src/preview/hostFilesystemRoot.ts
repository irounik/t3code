import type { ExecutionEnvironmentPlatformOs } from "@t3tools/contracts/environment";

/** Root the preview-browser file picker starts from on this environment. */
export function hostFilesystemRoot(os: ExecutionEnvironmentPlatformOs | undefined): string {
  return os === "windows" ? "C:\\" : "/";
}

/** Absolute path of a picker entry listed under `root`. */
export function joinHostFilesystemPath(root: string, relativePath: string): string {
  const windows = /^[A-Za-z]:[\\/]/.test(root);
  const separator = windows ? "\\" : "/";
  const parts = relativePath.replaceAll("\\", "/").split("/").filter(Boolean);
  if (parts.length === 0) return root;
  const base = root.endsWith("/") || root.endsWith("\\") ? root : `${root}${separator}`;
  return `${base}${parts.join(separator)}`;
}
