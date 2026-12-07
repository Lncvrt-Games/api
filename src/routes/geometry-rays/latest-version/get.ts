import { Context } from "elysia";
import axios from "axios";
import { getDatabaseConnection, jsonResponse } from "../../../lib/util";
import { launcherVersionManifest } from "../../../lib/tables";
import { and, desc, eq } from "drizzle-orm";

export const handler = async (context: Context) => {
  if (context.query.game == "lncvrt-edition") {
    const dbResult = getDatabaseConnection(0);
    if (!dbResult)
      return jsonResponse(
        { success: false, message: "Failed to connect to database" },
        500,
      );
    const { connection, db } = dbResult;

    const version = await db
      .select({
        versionName: launcherVersionManifest.versionName,
      })
      .from(launcherVersionManifest)
      .where(
        and(
          eq(launcherVersionManifest.hidden, false),
          eq(launcherVersionManifest.game, 13),
        ),
      )
      .orderBy(desc(launcherVersionManifest.place))
      .limit(1)
      .execute();

    connection.end();

    return version[0] ? version[0].versionName : "-1";
  } else {
    const request = await axios.get(
      "https://georays.puppet57.xyz/php-code/get-latest-version.php",
      context.query.game == "fyre"
        ? {
            params: {
              fyre: "fyre",
            },
          }
        : undefined,
    );
    return String(request.data).trim();
  }
};
