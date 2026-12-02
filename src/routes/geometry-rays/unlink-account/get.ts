import { Context } from "elysia";
import axios from "axios";
import {
  getClientIp,
  getDatabaseConnection,
  jsonResponse,
} from "../../../lib/util";
import { checkAuthorization } from "../../../lib/auth";
import { geometryRaysUsers } from "../../../lib/tables";
import { eq } from "drizzle-orm";
import { encryptPasswordEnvelope } from "../../../lib/georaysAuth";

export const handler = async (context: Context) => {
  const dbInfo0 = getDatabaseConnection(0);
  const dbInfo2 = getDatabaseConnection(2);

  if (!dbInfo0 || !dbInfo2)
    return jsonResponse(
      { success: false, message: "Failed to connect to database" },
      500,
    );
  const { connection: connection0, db: db0 } = dbInfo0;
  const { connection: connection2, db: db2 } = dbInfo2;

  const ip = getClientIp(context);
  const authorizationToken = context.headers.authorization;
  const authResult = await checkAuthorization(
    authorizationToken as string,
    db0,
    ip,
  );
  if (!authResult.valid) {
    connection0.end();
    connection2.end();
    return jsonResponse({ success: false, message: "Unauthorized" }, 401);
  }
  const userId = authResult.id;

  const [result] = await db2
    .delete(geometryRaysUsers)
    .where(eq(geometryRaysUsers.id, userId));

  connection0.end();
  connection2.end();

  if (result.affectedRows != 1) {
    return jsonResponse(
      {
        success: false,
        message: "Your account is not linked to a Geometry Rays account",
      },
      400,
    );
  } else {
    return jsonResponse({ success: true, message: null });
  }
};
