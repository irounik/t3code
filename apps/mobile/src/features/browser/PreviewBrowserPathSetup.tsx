import { previewBrowserSetupOffered } from "@t3tools/client-runtime/preview/preview-browser-setup";
import { AuthSettingsWriteScope } from "@t3tools/contracts/auth";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { useNavigation } from "@react-navigation/native";
import { useGT } from "gt-react-native";
import { useEffect, useRef } from "react";
import { View } from "react-native";
import { useAtomValue } from "@effect/atom-react";

import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { serverEnvironment } from "../../state/server";
import { useEnvironmentScope } from "../../state/session";

export function PreviewBrowserPathSetup(props: {
  readonly environmentId: EnvironmentId;
  readonly unavailable: string | null;
  readonly previewReady: boolean;
  readonly onSaved: () => void;
}) {
  const gt = useGT();
  const navigation = useNavigation();
  const settings = useAtomValue(serverEnvironment.settingsValueAtom(props.environmentId));
  const config = useAtomValue(serverEnvironment.configValueAtom(props.environmentId));
  const canWrite = useEnvironmentScope(props.environmentId, AuthSettingsWriteScope);
  const path = settings?.browserExecutablePath ?? "";
  const previousPath = useRef(path);
  const onSaved = props.onSaved;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- retries the preview stream when the saved browser path changes
  useEffect(() => {
    if (previousPath.current.trim() === "" && path.trim() !== "") onSaved();
    previousPath.current = path;
  }, [onSaved, path]);
  if (
    !canWrite ||
    config?.environment.capabilities.browserExecutablePath !== true ||
    !previewBrowserSetupOffered({
      path: settings?.browserExecutablePath,
      unavailable: props.unavailable,
      previewReady: props.previewReady,
    })
  ) {
    return null;
  }

  return (
    <View className="w-full gap-3">
      <AppText className="text-center text-sm text-foreground">{gt`Set a preview browser`}</AppText>
      <AppText className="text-center text-sm text-foreground-muted">
        {gt`Choose a Chromium executable on this environment, or leave the download running.`}
      </AppText>
      {props.unavailable ? (
        <AppText className="text-center text-sm text-foreground-muted">{props.unavailable}</AppText>
      ) : null}
      <View className="items-center">
        <Button
          label={gt`Choose file`}
          tone="secondary"
          onPress={() =>
            navigation.navigate("PreviewBrowserFilePicker", {
              environmentId: String(props.environmentId),
            })
          }
        />
      </View>
    </View>
  );
}
