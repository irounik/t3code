import {
  hostFilesystemRoot,
  joinHostFilesystemPath,
} from "@t3tools/client-runtime/preview/host-filesystem-root";
import { resolveFilesystemReadAccess } from "@t3tools/client-runtime/state/filesystem";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { useNavigation, type StaticScreenProps } from "@react-navigation/native";
import { useAtomValue } from "@effect/atom-react";
import { useGT, useMessages } from "gt-react-native";
import { useState } from "react";
import { View } from "react-native";

import { AppBar } from "../../components/ui/AppBar";
import { AppText } from "../../components/ui/AppText";
import { LoadingScreen } from "../../components/LoadingScreen";
import { ScreenContent } from "../../components/ui/ScreenContent";
import { environmentSession } from "../../state/session";
import { serverEnvironment } from "../../state/server";
import { useEnvironmentConnection } from "../../state/presentation";
import { useEnvironmentQuery } from "../../state/query";
import { useAtomCommand } from "../../state/use-atom-command";
import { FileTreeBrowser } from "../files/FileTreeBrowser";
import { useFileTreeEntries } from "../files/useFileTreeEntries";

type PreviewBrowserFilePickerScreenProps = StaticScreenProps<{
  readonly environmentId: string;
}>;

export function PreviewBrowserFilePickerScreen({ route }: PreviewBrowserFilePickerScreenProps) {
  const navigation = useNavigation();
  const gt = useGT();
  const messages = useMessages();
  const environmentId = EnvironmentId.make(route.params.environmentId);
  const config = useAtomValue(serverEnvironment.configValueAtom(environmentId));
  const root = hostFilesystemRoot(config?.environment.platform.os);
  const fileAccessSession = useEnvironmentQuery(environmentSession.sessionStateAtom(environmentId));
  const fileEnvironment = useEnvironmentConnection(environmentId);
  const fileAccess = resolveFilesystemReadAccess(
    {
      isCatalogReady: fileEnvironment.isReady,
      connection: fileEnvironment.connection,
      session: fileAccessSession.data,
      sessionError: fileAccessSession.error,
    },
    messages,
  );
  const entriesQuery = useFileTreeEntries({
    environmentId,
    cwd: fileAccess.canReadFiles ? root : null,
    searchQuery: "",
  });
  const updateSettings = useAtomCommand(serverEnvironment.updateSettings, {
    label: "preview browser path",
    reportFailure: true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = (relativePath: string) => {
    if (saving) return;
    setSaving(true);
    setError(null);
    void updateSettings({
      environmentId,
      input: { patch: { browserExecutablePath: joinHostFilesystemPath(root, relativePath) } },
    }).then((result) => {
      setSaving(false);
      if (result._tag === "Failure") {
        if (isAtomCommandInterrupted(result)) return;
        const failure = squashAtomCommandFailure(result);
        setError(failure instanceof Error ? failure.message : gt`The save failed.`);
        return;
      }
      navigation.goBack();
    });
  };

  if (!fileAccess.canReadFiles) {
    if (fileAccess.isPending) {
      return (
        <LoadingScreen message={gt`Checking file access...`} messagePlacement="above-spinner" />
      );
    }
    return (
      <View className="flex-1">
        <AppBar title={gt`Choose browser`} onBack={() => navigation.goBack()} />
        <AppText className="px-4 py-6 text-center text-sm text-foreground-muted">
          {fileAccess.error ?? gt`This connection cannot read host files.`}
        </AppText>
      </View>
    );
  }

  return (
    <View className="flex-1">
      <AppBar
        title={gt`Choose browser`}
        subtitle={root}
        onBack={() => navigation.goBack()}
        refresh={{ accessibilityLabel: gt`Refresh files`, onPress: entriesQuery.refresh }}
      />
      {error ? (
        <AppText className="px-4 py-2 text-center text-sm text-foreground-muted">{error}</AppText>
      ) : null}
      <ScreenContent>
        <FileTreeBrowser
          key={JSON.stringify([environmentId, root])}
          revealSelection={entriesQuery.revealSelection}
          expandedPaths={entriesQuery.expandedPaths}
          setExpandedPaths={entriesQuery.setExpandedPaths}
          entries={entriesQuery.entries}
          loadingDirectories={entriesQuery.loadingDirectories}
          onLoadDirectory={entriesQuery.loadDirectory}
          error={entriesQuery.error}
          isPending={entriesQuery.isPending || saving}
          isRefreshing={entriesQuery.isRefreshing}
          searchQuery=""
          searchResultPaths={null}
          searchTruncated={false}
          selectedPath={entriesQuery.selectedPath}
          onRefresh={entriesQuery.refresh}
          onSelectFile={(path) => {
            entriesQuery.selectPath(path);
            pick(path);
          }}
        />
      </ScreenContent>
    </View>
  );
}
