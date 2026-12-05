import { Context } from "elysia";
import axios from "axios";
import { jsonResponse } from "../../../lib/util";

export const handler = async (context: Context) => {
  const request = await axios.get(
    "https://georays.puppet57.xyz/php-code/download-level.php",
    {
      params: {
        id: context.params.id,
      },
    },
  );
  const data = request.data;

  if (!String(data).includes(";;;;;")) {
    return jsonResponse({ success: false, message: request.data });
  }

  const level_download_result_parts = data.split(";;;;;");
  const level_download_result_parts_empty_user = data.split(";;;;;;");
  const name_desc = level_download_result_parts[0].split(";");

  const online_level_name = name_desc[0];
  const online_level_desc = name_desc[1];
  const online_level_diff = Number(name_desc[2]);
  const online_level_creator = name_desc.length > 4 ? name_desc[4] : "";
  const online_level_downloads = Number(name_desc[5]);
  const online_level_likes = Number(name_desc[6]);
  const online_level_dislikes = Number(name_desc[7]);
  const online_level_data =
    name_desc.length > 4
      ? level_download_result_parts[1]
      : level_download_result_parts_empty_user[1];
  const online_level_rated = name_desc[3] != "0";

  return jsonResponse({
    success: true,
    data: {
      name: online_level_name,
      description:
        online_level_desc.trim().length == 0 ? null : online_level_desc,
      downloads: online_level_downloads,
      likes: online_level_likes,
      dislikes: online_level_dislikes,
      difficulty: online_level_diff,
      creator: online_level_creator,
      rated: online_level_rated,
      levelString: online_level_data,
    },
  });
};
