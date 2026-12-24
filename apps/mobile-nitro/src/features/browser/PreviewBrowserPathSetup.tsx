import { useAtomValue } from "@effect/atom-react";
import { previewBrowserSetupOffered } from "@t3tools/client-runtime/preview/preview-browser-setup";
import { AuthSettingsWriteScope } from "@t3tools/contracts/auth";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { msg } from "gt-i18n";
import { useEffect, useRef } from "react";
import { useNavigation } from "nitro-ui-navigation";
import { Text, View } from "nitro-ui-renderer";

import { useMessages } from "../../i18n/messages.ts";
import { serverEnvironment, useEnvironmentScope } from "../../state/server.ts";
import { Button } from "../../ui/Button.tsx";
import { useTheme } from "../../ui/theme.ts";

export function PreviewBrowserPathSetup(props: {
  readonly environmentId: EnvironmentId;
  readonly unavailable: string | null;
  readonly previewReady: boolean;
  readonly onSaved: () => void;
}) {
  const m = useMessages();
  const theme = useTheme();
  const navigation = useNavigation<{
    navigate(
      screen: "PreviewBrowserFilePicker",
      params: { readonly environmentId: EnvironmentId },
    ): void;
  }>();
  const settings = useAtomValue(serverEnvironment.settingsValueAtom(props.environmentId));
  const config = useAtomValue(serverEnvironment.configValueAtom(props.environmentId));
  const canWrite = useEnvironmentScope(props.environmentId, AuthSettingsWriteScope);
  const path = settings?.browserExecutablePath ?? "";
  const previousPath = useRef(path);
  const onSaved = props.onSaved;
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
    <View layout={{ alignSelf: "stretch", gap: 12 }}>
      <Text fontSize={14} color={theme.foreground} textAlign="center" numberOfLines={0}>
        {m(msg("Set a preview browser"))}
      </Text>
      <Text fontSize={14} color={theme.muted} textAlign="center" numberOfLines={0}>
        {m(msg("Choose a Chromium executable on this environment, or leave the download running."))}
      </Text>
      {props.unavailable ? (
        <Text fontSize={14} color={theme.muted} textAlign="center" numberOfLines={0}>
          {props.unavailable}
        </Text>
      ) : null}
      <View layout={{ alignItems: "center" }}>
        <Button
          label={m(msg("Choose file"))}
          tone="secondary"
          onPress={() =>
            navigation.navigate("PreviewBrowserFilePicker", {
              environmentId: props.environmentId,
            })
          }
        />
      </View>
    </View>
  );
}
