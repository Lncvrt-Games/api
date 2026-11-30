import { Context } from "elysia";
import {
  isAllowedDatabaseVersion,
  isAllowedVersion,
  isBetaVersion,
  isLatestVersion,
} from "../lib/util";

export const handler = async ({ request, set }: Context) => {
  set.headers["Content-Type"] = "text/plain";
  const requester = request.headers.get("Requester") ?? "0";
  const clientVersion = request.headers.get("ClientVersion") ?? "0";

  if (requester === "BerryDashGodotClient") {
    const allowedVersions = ["1.0.0", "1.1.0"];

    let permissions = "all";

    if (allowedVersions.indexOf(clientVersion) !== -1) {
      permissions = "all";
    } else {
      permissions = "client";
    }

    return permissions + ";" + allowedVersions[allowedVersions.length - 1];
  } else if (isLatestVersion(clientVersion)) return "1";
  else if (isBetaVersion(clientVersion)) return "4";
  else if (
    isAllowedVersion(clientVersion) &&
    isAllowedDatabaseVersion(clientVersion)
  )
    return "2";
  else if (isAllowedVersion(clientVersion)) return "3";
  return "-1";
};
