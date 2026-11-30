import { Context, redirect } from "elysia";
import { files, launcherVersionManifest, mods } from "../../../lib/tables";
import { getDatabaseConnection, jsonResponse } from "../../../lib/util";
import { eq, sql } from "drizzle-orm";
import path from "node:path";

export const handler = async (context: Context) => {
  const dbResult = getDatabaseConnection(0);
  if (!dbResult) return jsonResponse({ success: false, data: null }, 400);
  const { connection, db } = dbResult;

  const versionId = context.query.versionId;
  const modId = context.query.modId;
  const downloadId = Number(context.query.downloadId);

  const result = await db
    .select({ path: files.path, hash: files.hash, host: files.host })
    .from(files)
    .where(eq(files.id, downloadId))
    .execute();

  if (result.length != 1)
    return jsonResponse({ success: false, data: null }, 400);

  if (versionId)
    await db
      .update(launcherVersionManifest)
      .set({ downloadCount: sql`${launcherVersionManifest.downloadCount} + 1` })
      .where(eq(launcherVersionManifest.id, versionId));

  if (modId)
    await db
      .update(mods)
      .set({ downloadCount: sql`${mods.downloadCount} + 1` })
      .where(eq(mods.id, Number(modId)));

  connection.end();

  const url =
    result[0].host == 1
      ? "https://github.com/" + result[0].path
      : `https://github.com/Lncvrt/lncvrt-games-artifacts/releases/download/${result[0].hash}/${result[0].hash}${path.extname(result[0].path)}`;
  if (context.query.redirect) {
    return redirect(url);
  } else {
    return jsonResponse({
      success: true,
      data: {
        url,
        hash: result[0].hash,
        fileName: path.basename(result[0].path),
      },
    });
  }
};
