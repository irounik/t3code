import {
  hostFilesystemRoot,
  joinHostFilesystemPath,
} from "@t3tools/client-runtime/preview/host-filesystem-root";
import {
  isAtomCommandInterrupted,
  runAtomCommand,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { ProjectEntry } from "@t3tools/contracts/project";
import { msg } from "gt-i18n";
import { useEffect, useRef, useState } from "react";
import { useNavigation, useRoute } from "nitro-ui-navigation";
import {
  List,
  ListDataSource,
  type ListItem,
  type ListRenderers,
  Text,
  View,
} from "nitro-ui-renderer";

import { useMessages } from "../../i18n/messages.ts";
import { useFilesystemReadAccess } from "../../state/filesystem.ts";
import { formatQueryError } from "../../state/forge.ts";
import { useAtomValue } from "@effect/atom-react";
import { useOptionalAtomValue } from "../../state/optionalAtom.ts";
import { projectEnvironment } from "../../state/projects.ts";
import { appAtomRegistry } from "../../state/registry.ts";
import { serverEnvironment } from "../../state/server.ts";
import { ActivityIndicator } from "../../ui/ActivityIndicator.tsx";
import { fileIconName, Icon } from "../../ui/Icon.tsx";
import { NavigationBar } from "../../ui/NavigationBar.tsx";
import { Pressable } from "../../ui/Pressable.tsx";
import { useTheme } from "../../ui/theme.ts";
import { ListMessage } from "../forge/ForgeUI.tsx";

type PickerParams = { readonly environmentId: EnvironmentId };

type Rows = {
  entry: {
    readonly entry: ProjectEntry;
    readonly onPress: (entry: ProjectEntry) => void;
  };
  message: { readonly icon: string; readonly title: string; readonly detail: string };
};

function parentDirectory(directory: string): string {
  const index = directory.lastIndexOf("/");
  return index < 0 ? "" : directory.slice(0, index);
}

function EntryRow(props: {
  readonly entry: ProjectEntry;
  readonly onPress: (entry: ProjectEntry) => void;
}) {
  const theme = useTheme();
  const directory = props.entry.kind === "directory";
  const name = props.entry.path.split("/").at(-1) ?? props.entry.path;
  return (
    <View layout={{ paddingHorizontal: 8 }}>
      <Pressable
        onPress={() => props.onPress(props.entry)}
        layout={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          minHeight: 46,
          paddingLeft: 8,
          paddingRight: 8,
        }}
        style={{ cornerRadius: 12, cornerCurve: "continuous" }}
      >
        <Icon
          name={directory ? "folder" : fileIconName(props.entry.path)}
          size={17}
          color={theme.iconSubtle}
        />
        <Text fontSize={14} color={theme.foreground} numberOfLines={1} layout={{ flex: 1 }}>
          {name}
        </Text>
        {directory ? <Icon name="chevron.right" size={12} color={theme.iconMuted} /> : null}
      </Pressable>
    </View>
  );
}

const renderers: ListRenderers<Rows> = {
  entry: ({ item }) => <EntryRow entry={item.data.entry} onPress={item.data.onPress} />,
  message: ({ item }) => <ListMessage {...item.data} />,
};

export function PreviewBrowserFilePickerScreen() {
  const navigation = useNavigation();
  const params = useRoute().params as PickerParams;
  const m = useMessages();
  const theme = useTheme();
  const config = useAtomValue(serverEnvironment.configValueAtom(params.environmentId));
  const root = hostFilesystemRoot(config?.environment.platform.os);
  const access = useFilesystemReadAccess(params.environmentId);
  const [directory, setDirectory] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rows] = useState(() => new ListDataSource<Rows>());
  const listingAtom = access.canReadFiles
    ? projectEnvironment.listEntries({
        environmentId: params.environmentId,
        input: { cwd: root, directoryPath: directory },
      })
    : null;
  const listing = useOptionalAtomValue(listingAtom);
  const pickRef = useRef<(relativePath: string) => void>(() => {});

  const pick = (relativePath: string) => {
    if (saving) return;
    setSaving(true);
    setError(null);
    void runAtomCommand(appAtomRegistry, serverEnvironment.updateSettings, {
      environmentId: params.environmentId,
      input: { patch: { browserExecutablePath: joinHostFilesystemPath(root, relativePath) } },
    }).then((result) => {
      setSaving(false);
      if (result._tag === "Failure") {
        if (isAtomCommandInterrupted(result)) return;
        const failure = squashAtomCommandFailure(result);
        setError(failure instanceof Error ? failure.message : m(msg("The save failed.")));
        return;
      }
      navigation.goBack();
    });
  };

  // The list rows call the latest pick handler after a press.
  useEffect(() => {
    pickRef.current = pick;
  });

  // The native List owns its rows outside React.
  useEffect(() => {
    const message = (icon: string, title: string, detail = ""): ListItem<Rows> => ({
      type: "message",
      key: "message",
      data: { icon, title, detail },
    });
    if (!access.canReadFiles) {
      rows.replaceData([
        access.isPending
          ? message("ellipsis", m(msg("Checking file access...")))
          : message(
              "lock",
              m(msg("Files unavailable")),
              access.error ?? m(msg("This connection cannot read host files.")),
            ),
      ]);
      return;
    }
    if (listing === null || listing._tag === "Initial") {
      rows.replaceData([message("ellipsis", m(msg("Loading files…")))]);
      return;
    }
    if (listing._tag !== "Success") {
      rows.replaceData([
        message(
          "exclamationmark.triangle",
          m(msg("Couldn't load files")),
          listing._tag === "Failure" ? formatQueryError(listing.cause) : "",
        ),
      ]);
      return;
    }
    const items: Array<ListItem<Rows>> = listing.value.entries.map((entry) => ({
      type: "entry",
      key: entry.path,
      data: {
        entry,
        onPress: (pressed) => {
          if (pressed.kind === "directory") setDirectory(pressed.path);
          else pickRef.current(pressed.path);
        },
      },
    }));
    if (items.length === 0) {
      items.push(message("folder", m(msg("This folder is empty"))));
    }
    rows.replaceData(items);
  }, [access.canReadFiles, access.error, access.isPending, listing, m, rows]);

  return (
    <View layout={{ flex: 1 }} style={{ background: theme.screen }}>
      <NavigationBar
        title={{
          text: m(msg("Choose browser")),
          subtitle: directory === "" ? root : joinHostFilesystemPath(root, directory),
        }}
        actions={
          directory === ""
            ? undefined
            : {
                items: [{ id: "up", title: m(msg("Up")), systemImage: "arrow.up" }],
                onSelect: () => setDirectory(parentDirectory(directory)),
              }
        }
      />
      {error ? (
        <Text fontSize={14} color={theme.muted} textAlign="center" numberOfLines={0}>
          {error}
        </Text>
      ) : null}
      {saving ? <ActivityIndicator /> : null}
      <List dataSource={rows} renderers={renderers} estimatedItemSize={46} layout={{ flex: 1 }} />
    </View>
  );
}
