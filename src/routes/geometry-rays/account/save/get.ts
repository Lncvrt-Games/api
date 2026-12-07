import { Context } from "elysia";
import {
  getClientIp,
  getDatabaseConnection,
  jsonResponse,
} from "../../../../lib/util";
import { checkAuthorization } from "../../../../lib/auth";
import { geometryRaysUserData, users } from "../../../../lib/tables";
import { eq } from "drizzle-orm";

export const handler = async (context: Context) => {
  const dbInfo0 = getDatabaseConnection(0);
  const dbInfo2 = getDatabaseConnection(2);

  if (!dbInfo0 || !dbInfo2)
    return jsonResponse(
      { success: false, message: "Failed to connect to database", data: null },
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
    return jsonResponse(
      { success: false, message: "Unauthorized", data: null },
      401,
    );
  }
  const userId = authResult.id;

  const result = await db2
    .select({
      saveData: geometryRaysUserData.saveData,
    })
    .from(geometryRaysUserData)
    .where(eq(geometryRaysUserData.id, userId))
    .execute();
  const result2 = await db0
    .select({ username: users.username, admin: users.admin })
    .from(users)
    .where(eq(users.id, userId))
    .execute();

  connection0.end();
  connection2.end();

  if (!result || !result)
    return jsonResponse(
      { success: false, message: "Unauthorized", data: null },
      401,
    );

  let savedata = JSON.parse(result[0].saveData);
  if (!savedata.account) savedata.account = {};
  savedata.account.id = userId;
  savedata.account.name = result2[0].username;
  savedata.account.session = authorizationToken;
  if (result2[0].admin) savedata.account.admin = true;
  return jsonResponse(
    {
      success: true,
      message: "Successfully loaded account data",
      data: savedata,
    },
    200,
  );
};
