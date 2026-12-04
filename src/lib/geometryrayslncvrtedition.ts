import {
  allowedDatabaseVersions,
  allowedVersions,
  betaVersions,
  latestVersion,
} from "../info/geometryrayslncvrtedition";

export const isLatestGRLEVersion = (version: string) =>
  version === latestVersion;

export const isBetaGRLEVersion = (version: string) =>
  betaVersions.includes(version);

export const isAllowedGRLEVersion = (version: string) =>
  allowedVersions.includes(version);

export const isAllowedGRLEDatabaseVersion = (version: string) =>
  allowedDatabaseVersions.includes(version);
