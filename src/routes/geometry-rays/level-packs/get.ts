import axios from "axios";
import { jsonResponse } from "../../../lib/util";

export const handler = async () => {
  const request = await axios.get(
    "https://georays.puppet57.xyz/php-code/level-packs.php",
  );
  const data = request.data;

  const levelPacks = [];
  for (const levelPack of data.split(";")) {
    const split = levelPack.split(":");
    levelPacks.push({
      id: Number(split[0]),
      name: split[1],
      difficulty: Number(split[2]),
    });
  }

  return jsonResponse({ success: true, data: levelPacks });
};
