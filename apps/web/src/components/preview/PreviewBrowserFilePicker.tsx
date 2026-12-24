import { hostFilesystemRoot } from "@t3tools/client-runtime/preview/host-filesystem-root";
import { squashAtomCommandFailure } from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { useAtomValue } from "@effect/atom-react";
import { T, useGT } from "gt-react";
import { lazy, Suspense, useState } from "react";

import { useAtomCommand } from "~/state/use-atom-command";
import { useRightPanelStore } from "~/rightPanelStore";
import { serverEnvironment } from "~/state/server";

const FileBrowserPanel = lazy(() => import("~/components/files/FileBrowserPanel"));

export function PreviewBrowserFilePicker(props: {
  readonly environmentId: EnvironmentId;
  readonly threadRef?: ScopedThreadRef;
  readonly onPicked?: () => void;
}) {
  const gt = useGT();
  const config = useAtomValue(serverEnvironment.configValueAtom(props.environmentId));
  const root = hostFilesystemRoot(config?.environment.platform.os);
  const updateSettings = useAtomCommand(serverEnvironment.updateSettings, "preview browser path");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const pick = (path: string) => {
    if (saving) return;
    setSaving(true);
    setError(null);
    void updateSettings({
      environmentId: props.environmentId,
      input: { patch: { browserExecutablePath: path } },
    }).then((result) => {
      setSaving(false);
      if (result._tag === "Failure") {
        const failure = squashAtomCommandFailure(result);
        setError(failure instanceof Error ? failure.message : gt`The save failed.`);
        return;
      }
      if (props.threadRef) {
        useRightPanelStore.getState().closeSurface(props.threadRef, "browser-file");
        useRightPanelStore.getState().open(props.threadRef, "preview");
      }
      props.onPicked?.();
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-border px-3 py-2">
        <p className="text-sm font-medium text-foreground">
          <T>Choose a Chromium executable</T>
        </p>
        <p className="text-xs text-muted-foreground">
          <T>Open folders on this environment, then choose the browser file.</T>
        </p>
        {error ? (
          <p role="alert" className="text-xs text-muted-foreground">
            {error}
          </p>
        ) : null}
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        <Suspense fallback={null}>
          <FileBrowserPanel
            environmentId={props.environmentId}
            cwd={root}
            projectName={root}
            hostFolder
            selectedPath={null}
            selectedPathRevealId={0}
            workspaceMutationId={null}
            onOpenFile={pick}
          />
        </Suspense>
      </div>
    </div>
  );
}
