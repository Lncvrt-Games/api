import { Context } from "elysia";
import axios from "axios";
import { jsonResponse } from "../../../lib/util";

const endpointNames: Record<string, string> = {
  all: "level-name-search.php",
  name: "level-name-search.php",
  creator: "level-author-search.php",
  downloads: "get-most-downloaded.php",
  recent: "get-recent-levels.php",
  likes: "get-most-liked.php",
  "level-pack": "get-level-pack.php",
  featured: "get-featured.php",
};

export const handler = async (context: Context) => {
  if (
    (context.params.searchBy == "name" ||
      context.params.searchBy == "creator" ||
      context.params.searchBy == "level-pack" ||
      context.params.searchBy == "list") &&
    !context.query.search
  ) {
    return jsonResponse(
      {
        success: false,
        message:
          "You must provide 'search' query if using 'name', creator', 'level-pack', or 'list' in 'searchBy' query",
      },
      400,
    );
  }

  let levelsList = "";
  if (context.params.searchBy != "list") {
    const levelsListRequest = await axios.get(
      "https://georays.puppet57.xyz/php-code/" +
        endpointNames[context.params.searchBy],
      {
        params:
          context.params.searchBy == "name"
            ? { name: context.query.search }
            : context.params.searchBy == "creator"
              ? { creator: context.query.search }
              : context.params.searchBy == "level-pack"
                ? { id: context.query.search }
                : null,
      },
    );
    levelsList = levelsListRequest.data;
    if (!/^\d+(?:;\d+)*$/.test(levelsList)) {
      return jsonResponse({
        success: false,
        message: levelsList.trim().length == 0 ? "No levels found" : levelsList,
      });
    }
  }

  const request = await axios.get(
    "https://georays.puppet57.xyz/php-code/get-level-list.php",
    {
      params: {
        ids:
          context.params.searchBy == "list" ? context.query.search : levelsList,
        "send-new-values": "1",
      },
    },
  );
  const data = request.data;

  const levels = [];
  for (const level of data.split(";")) {
    const split = level.split(":");
    levels.push({
      id: Number(split[0]),
      name: split[1],
      creator: split[2],
      downloads: Number(split[5]),
      likes: Number(split[6]),
      dislikes: Number(split[7]),
      difficulty: Number(split[3]),
      rated: split[4] != "0",
    });
  }

  return jsonResponse({ success: true, data: levels });
};
