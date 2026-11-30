import { games, launcherVersionManifest } from "../../../lib/tables";
import { and, asc, desc, eq } from "drizzle-orm";
import { getDatabaseConnection, jsonResponse } from "../../../lib/util";
import { Context } from "elysia";

export const handler = async (context: Context) => {
  const dbResult = getDatabaseConnection(0);
  if (!dbResult)
    return jsonResponse({ error: "Failed to connect to database" }, 500);
  const { connection, db } = dbResult;

  const platform = context.query.platform;
  const arch = context.query.arch;
  const game = context.query.game;

  let showAll = false;
  if (!platform || !arch) showAll = true;

  let platformsToShow: string[] | null = null;
  if (!showAll) {
    if (platform == "windows") {
      if (arch == "x86") platformsToShow = ["windows-x86"];
      else if (arch == "x86_64" || arch == "x64")
        platformsToShow = ["windows-x64", "windows-x86"];
      else if (arch == "aarch64" || arch == "arm64")
        platformsToShow = ["windows-arm64"];
      else {
        connection.end();
        return jsonResponse(
          {
            message: "Unsupported architecture for Windows",
            versions: null,
            games: null,
          },
          400,
        );
      }
    } else if (platform == "linux") {
      if (arch == "x86") platformsToShow = ["linux-x86"];
      else if (arch == "x86_64" || arch == "x64")
        platformsToShow = [
          "linux-x64",
          "linux-x86",
          "windows-x64",
          "windows-x86",
        ];
      else if (arch == "aarch64" || arch == "arm64")
        platformsToShow = ["linux-arm64"];
      else {
        connection.end();
        return jsonResponse(
          {
            message: "Unsupported architecture for Linux",
            versions: null,
            games: null,
          },
          400,
        );
      }
    } else if (platform == "macos") {
      if (arch == "x86_64" || arch == "x64")
        platformsToShow = ["macos-x64", "macos-universal"];
      else if (arch == "aarch64" || arch == "arm64")
        platformsToShow = ["macos-arm64", "macos-universal", "macos-x64"];
      else {
        connection.end();
        return jsonResponse(
          {
            message: "Unsupported architecture for macOS",
            versions: null,
            games: null,
          },
          400,
        );
      }
    } else if (platform == "android") platformsToShow = ["android"];
    else if (platform == "ios") platformsToShow = ["ios"];
    else {
      connection.end();
      return jsonResponse(
        { message: "Unsupported platform", versions: null, games: null },
        400,
      );
    }
  }

  const versionsRaw = await db
    .select({
      id: launcherVersionManifest.id,
      displayName: launcherVersionManifest.displayName,
      releaseDate: launcherVersionManifest.releaseDate,
      game: launcherVersionManifest.game,
      versionName: launcherVersionManifest.versionName,
      downloads: launcherVersionManifest.downloads,
      executables: launcherVersionManifest.executables,
      modSupportDownloads: launcherVersionManifest.modSupportDownloads,
      place: launcherVersionManifest.place,
      changelog: launcherVersionManifest.changelog,
      category: launcherVersionManifest.category,
      lastRevision: launcherVersionManifest.lastRevision,
    })
    .from(launcherVersionManifest)
    .where(
      game != null
        ? and(
            eq(launcherVersionManifest.game, Number(game)),
            eq(launcherVersionManifest.hidden, false),
          )
        : eq(launcherVersionManifest.hidden, false),
    )
    .orderBy(
      asc(launcherVersionManifest.game),
      desc(launcherVersionManifest.place),
    )
    .execute();

  const versions = versionsRaw
    .map((v) => {
      const downloads: Record<string, number> = JSON.parse(v.downloads);
      const executables: (string | null)[] = JSON.parse(v.executables);
      const modSupportDownload: Record<string, number> = JSON.parse(
        v.modSupportDownloads,
      );

      let download: string | undefined = undefined;
      let executable: string | null | undefined = undefined;

      if (platformsToShow) {
        const downloadKeys = Object.keys(downloads);
        for (const key of platformsToShow) {
          if (key in downloads) {
            download = key;
            const idx = downloadKeys.indexOf(key);
            executable = executables[idx] ?? null;
            break;
          }
        }
      }

      const { versionName, ...rest } = v;
      return {
        ...rest,
        executables: platformsToShow ? undefined : executables,
        executable: platformsToShow ? executable : undefined,
        downloads: platformsToShow ? undefined : downloads,
        modSupportDownloads: platformsToShow ? undefined : modSupportDownload,
        download: platformsToShow
          ? download
            ? downloads[download]
            : undefined
          : undefined,
        modSupportDownload: platformsToShow
          ? download
            ? modSupportDownload[download]
            : undefined
          : undefined,
        wine:
          platformsToShow &&
          platform == "linux" &&
          download?.startsWith("windows")
            ? true
            : undefined,
      };
    })
    .filter((v) => {
      if (!platformsToShow) return true;
      return v.download !== undefined;
    });

  if (!game) {
    const gamesListRaw = await db.select().from(games).execute();
    const gamesList = gamesListRaw.map((v) => ({
      ...v,
      categoryNames: JSON.parse(v.categoryNames),
    }));

    connection.end();

    return jsonResponse({ versions: versions, games: gamesList });
  } else return jsonResponse(versions);
};
