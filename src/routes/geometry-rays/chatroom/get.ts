import axios from "axios";
import { Context } from "elysia";
import { jsonResponse } from "../../../lib/util";

export const handler = async (context: Context) => {
  const request = await axios.get(
    "https://georays.puppet57.xyz/php-code/get-chats.php",
  );
  return jsonResponse(
    request.data
      .trim()
      .split("\n")
      .filter((item: string) => {
        const [username, content] = item.split(": ");
        return (
          username &&
          content &&
          username.trim().length != 0 &&
          content.trim().length != 0
        );
      })
      .map((item: string) => {
        const [username, content] = item.split(": ");
        return {
          username,
          content,
        };
      }),
  );
};
