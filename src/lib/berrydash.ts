import {
  allowedDatabaseVersions,
  allowedVersions,
  latestBetaVersion,
  latestVersion
} from '../info/berrydash'

export const isLatestBerryDashVersion = (version: string) =>
  version === latestVersion

export const isBetaBerryDashVersion = (version: string) =>
  version === latestBetaVersion

export const isAllowedBerryDashVersion = (version: string) =>
  allowedVersions.includes(version)

export const isAllowedBerryDashDatabaseVersion = (version: string) =>
  allowedDatabaseVersions.includes(version)
