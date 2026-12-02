import { Context } from "elysia";
import axios from "axios";
import { jsonResponse } from "../../../lib/util";

export const handler = async (context: Context) => {
  const levelsInPackRequest = await axios.get(
    "https://georays.puppet57.xyz/php-code/get-level-pack.php",
    { params: { id: context.params.id } },
  );
  const levelsInPack = levelsInPackRequest.data;
  if (!/^\d+(?:;\d+)*$/.test(levelsInPack)) {
    return jsonResponse({ success: false, message: levelsInPack });
  }

  const request = await axios.get(
    "https://georays.puppet57.xyz/php-code/get-level-list.php",
    { params: { ids: levelsInPack } },
  );
  const data = request.data;

  const levels = [];
  for (const level of data.split(";")) {
    const split = level.split(":");
    levels.push({
      id: Number(split[0]),
      name: split[1],
      creator: split[2],
      difficulty: Number(split[3]),
      rated: split[4] != "0",
    });
  }

  return jsonResponse({ success: true, data: levels });
};
