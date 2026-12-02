import { mods, modVersions, users } from "../../../lib/tables";
import { and, asc, desc, eq, inArray, like } from "drizzle-orm";
import { getDatabaseConnection, jsonResponse } from "../../../lib/util";
import { Context } from "elysia";

export const handler = async (context: Context) => {
  const dbResult = getDatabaseConnection(0);
  if (!dbResult)
    return jsonResponse(
      { success: false, message: "Failed to connect to database" },
      500,
    );
  const { connection, db } = dbResult;

  const clientplatform = context.headers.clientplatform;
  const platform = clientplatform?.split("-")[0];
  const arch = clientplatform?.split("-")[1];
  const version = context.query.version;

  let platformsToShow: string[] | null = null;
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
    if (arch == "x86") platformsToShow = ["linux-x64"];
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

  const modsRaw = await db
    .select({
      id: mods.id,
      name: mods.name,
      creators: mods.creators,
      description: mods.description,
      downloadCount: mods.downloadCount,
    })
    .from(mods)
    .where(eq(mods.hidden, false))
    .orderBy(asc(mods.downloadCount), asc(mods.id))
    .execute();

  const modsFinal = (
    await Promise.all(
      modsRaw.map(async (v) => {
        const vi = await db
          .select({
            id: modVersions.id,
            downloads: modVersions.downloads,
            gameVersion: modVersions.gameVersion,
            releaseDate: modVersions.releaseDate,
            changelog: modVersions.changelog,
          })
          .from(modVersions)
          .where(
            and(
              eq(modVersions.hidden, false),
              eq(modVersions.gameVersion, version),
              like(modVersions.id, `${v.id}%`),
            ),
          )
          .orderBy(desc(modVersions.releaseDate))
          .execute();

        if (!vi || vi.length < 1) return;

        const downloads: Record<string, number> = JSON.parse(vi[0].downloads);
        let download: string | undefined = undefined;

        for (const key of platformsToShow) {
          if (key in downloads) {
            download = key;
            break;
          }
        }

        if (!download || !downloads[download]) return;

        const creators = await db
          .select({ username: users.username })
          .from(users)
          .where(inArray(users.id, JSON.parse(v.creators)))
          .execute();

        return {
          id: v.id,
          name: v.name,
          description: v.description,
          creators: creators.map((u) => u.username),
          downloads: v.downloadCount,
          released: vi[vi.length - 1].releaseDate,
          updated: vi[0].releaseDate,
          latestVersion: vi[0].id.substring(String(v.id).length + 1),
          latestDownload: downloads[download],
          changelog: vi[0].changelog,
        };
      }),
    )
  ).filter((v) => v != null);

  connection.end();

  return jsonResponse(modsFinal);
};
