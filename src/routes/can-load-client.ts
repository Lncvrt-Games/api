import { Context } from "elysia";
import {
  isAllowedBerryDashDatabaseVersion,
  isAllowedBerryDashVersion,
  isBetaBerryDashVersion,
  isLatestBerryDashVersion,
} from "../lib/berrydash";
import {
  isAllowedGRLEDatabaseVersion,
  isAllowedGRLEVersion,
  isBetaGRLEVersion,
  isLatestGRLEVersion,
} from "../lib/geometryrayslncvrtedition";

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
  } else if (requester === "GeometryRaysLEClient") {
    if (isLatestGRLEVersion(clientVersion)) return "1";
    else if (isBetaGRLEVersion(clientVersion)) return "4";
    else if (
      isAllowedGRLEVersion(clientVersion) &&
      isAllowedGRLEDatabaseVersion(clientVersion)
    )
      return "2";
    else if (isAllowedGRLEVersion(clientVersion)) return "3";
    else return "-1";
  } else if (isLatestBerryDashVersion(clientVersion)) return "1";
  else if (isBetaBerryDashVersion(clientVersion)) return "4";
  else if (
    isAllowedBerryDashVersion(clientVersion) &&
    isAllowedBerryDashDatabaseVersion(clientVersion)
  )
    return "2";
  else if (isAllowedBerryDashVersion(clientVersion)) return "3";
  return "-1";
};
