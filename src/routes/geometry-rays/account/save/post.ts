import { Context } from "elysia";
import {
  getClientIp,
  getDatabaseConnection,
  jsonResponse,
} from "../../../../lib/util";
import { checkAuthorization } from "../../../../lib/auth";
import { geometryRaysUserData } from "../../../../lib/tables";
import { eq } from "drizzle-orm";

type Body = {
  saveData: string;
};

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

  const body = context.body as Body;

  let userSaveData: any = {};
  try {
    userSaveData = JSON.parse(atob(body.saveData));
    if (userSaveData.account) delete userSaveData.account;
  } catch {
    connection0.end();
    connection2.end();
    return jsonResponse(
      { success: false, message: "Couldn't parse save data" },
      400,
    );
  }

  const serializedSaveData = JSON.stringify(userSaveData);

  await db2
    .insert(geometryRaysUserData)
    .values({
      id: userId,
      saveData: serializedSaveData,
    })
    .onDuplicateKeyUpdate({
      set: {
        saveData: serializedSaveData,
      },
    })
    .execute();

  connection0.end();
  connection2.end();

  return jsonResponse({
    success: true,
    message: "Successfully saved account data",
  });
};
