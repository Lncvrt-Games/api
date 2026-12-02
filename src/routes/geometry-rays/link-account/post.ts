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

interface Body {
  username: string;
  password: string;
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

  const isAlreadyLinked = await db2
    .select()
    .from(geometryRaysUsers)
    .where(eq(geometryRaysUsers.id, userId))
    .execute();

  if (isAlreadyLinked.length != 0) {
    connection0.end();
    connection2.end();
    return jsonResponse(
      {
        success: false,
        message: "This account is already linked to a Geometry Rays account",
      },
      400,
    );
  }

  const body = context.body as Body;

  const params = new URLSearchParams();
  params.append("user", body.username);
  params.append("pass", body.password);

  const request = await axios.post(
    "https://georays.puppet57.xyz/php-code/login.php",
    params,
  );
  const loggedIn = request.data == "Logged in!";

  if (!loggedIn) {
    return jsonResponse(
      {
        success: false,
        message: "Invalid Geometry Rays account credentials",
      },
      401,
    );
  }

  await db2.insert(geometryRaysUsers).values({
    id: userId,
    linked_at: Math.floor(Date.now() / 1000),
    username: body.username,
    password: encryptPasswordEnvelope(body.password, body.username),
  });

  return jsonResponse({
    success: true,
    message: null,
  });
};
