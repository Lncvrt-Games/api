import { launcherUpdates } from "../../../lib/tables";
import { desc } from "drizzle-orm";
import {
  generateSignature,
  getDatabaseConnection,
  jsonResponse,
} from "../../../lib/util";

export const handler = async () => {
  const dbResult = getDatabaseConnection(0);
  if (!dbResult)
    return jsonResponse(
      { success: false, message: "Failed to connect to database" },
      500,
    );
  const { connection, db } = dbResult;

  const version = await db
    .select({
      version: launcherUpdates.version,
    })
    .from(launcherUpdates)
    .orderBy(desc(launcherUpdates.id))
    .limit(1);

  connection.end();

  return new Response(version[0].version, {
    headers: {
      "Content-Type": "text/plain",
      "X-Signature": generateSignature(version[0].version),
    },
  });
};
