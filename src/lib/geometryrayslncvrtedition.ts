import {
  allowedDatabaseVersions,
  allowedVersions,
  latestBetaVersion,
  latestVersion,
} from "../info/geometryrayslncvrtedition";

export const isLatestGRLEVersion = (version: string) =>
  version === latestVersion;

export const isBetaGRLEVersion = (version: string) =>
  version === latestBetaVersion;

export const isAllowedGRLEVersion = (version: string) =>
  allowedVersions.includes(version);

export const isAllowedGRLEDatabaseVersion = (version: string) =>
  allowedDatabaseVersions.includes(version);
