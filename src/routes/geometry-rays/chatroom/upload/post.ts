import { Context } from "elysia";
import axios from "axios";
import {
  getClientIp,
  getDatabaseConnection,
  jsonResponse,
} from "../../../../lib/util";
import { checkAuthorization } from "../../../../lib/auth";
import { geometryRaysUsers } from "../../../../lib/tables";
import { eq } from "drizzle-orm";

interface Body {
  content: string;
}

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

  const linkedAccount = await db2
    .select({
      username: geometryRaysUsers.username,
      password: geometryRaysUsers.password,
    })
    .from(geometryRaysUsers)
    .where(eq(geometryRaysUsers.id, userId))
    .execute();

  if (linkedAccount.length != 1) {
    connection0.end();
    connection2.end();
    return jsonResponse(
      {
        success: false,
        message: "This account is not linked to a Geometry Rays account",
      },
      400,
    );
  }

  const body = context.body as Body;

  const params = new URLSearchParams();
  params.append("user", linkedAccount[0].username);
  params.append("pass", linkedAccount[0].password);
  params.append("msg", body.content);

  const request = await axios.post(
    "https://georays.puppet57.xyz/php-code/send-chat.php",
    params,
    {
      headers: {
        Requester: "LncvrtGamesAPI",
      },
    },
  );
  const sent = request.data.trim() == "message sent";

  return jsonResponse({
    success: sent,
    message: sent ? null : request.data.trim(),
  });
};
