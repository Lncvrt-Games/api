import { Context } from "elysia";
import { launcherUpdates } from "../../../lib/tables";
import { eq } from "drizzle-orm";
import {
  generateSignature,
  getDatabaseConnection,
  jsonResponse,
} from "../../../lib/util";

export const handler = async (context: Context) => {
  const dbResult = getDatabaseConnection(0);
  if (!dbResult)
    return jsonResponse(
      { success: false, message: "Failed to connect to database" },
      500,
    );
  const { connection, db } = dbResult;

  const version = context.headers.clientversion ?? "";

  const versionInfo = await db
    .select({
      canSkipUpdate: launcherUpdates.canSkipUpdate,
    })
    .from(launcherUpdates)
    .where(eq(launcherUpdates.version, version));

  connection.end();

  const response = (versionInfo[0] ? versionInfo[0].canSkipUpdate : false)
    ? "yes"
    : "no";
  return new Response(response, {
    headers: {
      "Content-Type": "text/plain",
      "X-Signature": generateSignature(response),
    },
  });
};
