import { Context } from "elysia";
import axios from "axios";

export const handler = async (context: Context) => {
  const request = await axios.get(
    "https://georays.puppet57.xyz/php-code/get-latest-version.php",
    context.query.game == "fyre"
      ? {
          params: {
            fyre: "fyre",
          },
        }
      : undefined,
  );
  return String(request.data).trim();
};
