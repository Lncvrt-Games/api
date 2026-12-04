import {
  allowedDatabaseVersions,
  allowedVersions,
  latestBetaVersion,
  latestVersion,
} from "../info/berrydash";

export const isLatestBerryDashVersion = (version: string) =>
  version === latestVersion;

export const isBetaBerryDashVersion = (version: string) =>
  version === latestBetaVersion;

export const isAllowedBerryDashVersion = (version: string) =>
  allowedVersions.includes(version);

export const isAllowedBerryDashDatabaseVersion = (version: string) =>
  allowedDatabaseVersions.includes(version);

export const checkClientDatabaseVersion = (request: Request) => {
  const requester = request.headers.get("http_requester") ?? "";
  const clientVersion = request.headers.get("http_clientversion") ?? "";
  if (requester !== "BerryDashClient") return "-998";
  if (!allowedDatabaseVersions.includes(clientVersion)) return "-998";
};
