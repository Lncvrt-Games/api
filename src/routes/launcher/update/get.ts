import { files, launcherUpdates } from "../../../lib/tables";
import { desc, eq } from "drizzle-orm";
import { getDatabaseConnection, jsonResponse } from "../../../lib/util";
import { Context } from "elysia";
import path from "node:path";

export const handler = async (context: Context) => {
  const dbResult = getDatabaseConnection(0);
  if (!dbResult) return;
  const { connection, db } = dbResult;

  const target = context.query.target;
  const arch = context.query.arch ?? undefined;
  // const currentVersion = context.query.currentVersion

  const versionsData = await db
    .select({
      version: launcherUpdates.version,
      notes: launcherUpdates.notes,
      releaseDate: launcherUpdates.releaseDate,
      downloadData: launcherUpdates.downloadData,
    })
    .from(launcherUpdates)
    .orderBy(desc(launcherUpdates.id))
    .limit(1)
    .execute();

  if (versionsData.length != 1) return;

  const downloadData = JSON.parse(versionsData[0].downloadData)[
    (target.split("-")[0] == "linux" && arch ? target + "-" + arch : target)
      .replace("windows", "win")
      .replace("darwin", "macos")
      .replace("x86_64", "x64")
      .replace("aarch64", "arm64")
      .replace("fedora", "redhat")
  ];

  if (!downloadData) return;

  const fileInfo = await db
    .select({ path: files.path, hash: files.hash })
    .from(files)
    .where(eq(files.id, downloadData.download));

  if (fileInfo.length != 1) return;

  connection.end();
  return jsonResponse({
    version: versionsData[0].version,
    notes: versionsData[0].notes,
    pub_date: versionsData[0].releaseDate,
    url: `https://github.com/Lncvrt/lncvrt-games-artifacts/releases/download/${fileInfo[0].hash}/${fileInfo[0].hash}${path.extname(fileInfo[0].path)}`,
    signature: downloadData.signature,
  });
};
