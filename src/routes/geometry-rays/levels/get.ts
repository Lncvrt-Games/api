import { Context } from "elysia";
import axios from "axios";
import { jsonResponse } from "../../../lib/util";

export const handler = async (context: Context) => {
  const levelsListRequest = await axios.get(
    "https://georays.puppet57.xyz/php-code/" +
      (context.query.searchBy == "name"
        ? "level-name-search.php"
        : "level-author-search.php"),
    {
      params:
        context.query.searchBy == "name"
          ? { name: context.query.search }
          : { creator: context.query.search },
    },
  );
  const levelsList = levelsListRequest.data;
  if (!/^\d+(?:;\d+)*$/.test(levelsList)) {
    return jsonResponse({
      success: false,
      message: levelsList.trim().length == 0 ? "No levels found" : levelsList,
    });
  }

  const request = await axios.get(
    "https://georays.puppet57.xyz/php-code/get-level-list.php",
    { params: { ids: levelsList } },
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
