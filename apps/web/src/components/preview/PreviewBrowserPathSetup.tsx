import { T, useGT } from "gt-react";

import { Button } from "~/components/ui/button";

export function PreviewBrowserPathSetup(props: {
  readonly saving: boolean;
  readonly error: string | null;
  readonly status: string | null;
  readonly onChoose: () => void;
  readonly onUseDownload?: () => void;
}) {
  const gt = useGT();

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-background p-4">
      <div className="flex w-full max-w-md flex-col gap-3">
        <div className="flex flex-col gap-1 text-center">
          <p className="text-sm font-medium text-foreground">
            <T>Set a preview browser</T>
          </p>
          <p className="text-sm text-muted-foreground">
            <T>Choose a Chromium executable on this environment, or leave the download running.</T>
          </p>
          {props.status ? (
            <p role="status" className="text-sm text-muted-foreground">
              {props.status}
            </p>
          ) : null}
        </div>
        {props.error ? (
          <p role="alert" className="text-center text-sm text-muted-foreground">
            {props.error}
          </p>
        ) : null}
        <div className="flex justify-center">
          <Button size="sm" disabled={props.saving} onClick={props.onChoose}>
            {gt`Choose file`}
          </Button>
        </div>
        {props.onUseDownload ? (
          <div className="flex justify-center">
            <Button size="sm" variant="ghost" disabled={props.saving} onClick={props.onUseDownload}>
              {gt`Use the downloaded browser`}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
