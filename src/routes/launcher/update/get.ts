import { jsonResponse } from "../../../lib/util";
import { Context } from "elysia";
import axios from "axios";

export const handler = async (context: Context) => {
  const target =
    typeof context.query.target === "string" ? context.query.target : undefined;
  const arch =
    typeof context.query.arch === "string" ? context.query.arch : undefined;
  const currentVersion =
    typeof context.query.currentVersion === "string"
      ? context.query.currentVersion
      : undefined;

  const request = await axios.get(
    "https://github.com/Lncvrt-Games/launcher/releases/latest/download/latest.json",
  );
  const updateData = request.data;

  if (!currentVersion || !target) {
    return jsonResponse(updateData);
  }

  let platTarget = (
    target.split("-")[0] == "linux" && arch ? target + "-" + arch : target
  )
    .replace("win-", "windows-")
    .replace("macos", "darwin")
    .replace("x64", "x86_64")
    .replace("arm64", "aarch64")
    .replace("redhat", "rpm")
    .replace("fedora", "rpm")
    .replace("debian", "deb");

  if (platTarget.includes("-rpm-")) {
    platTarget = platTarget.replace("-rpm-", "-");
    platTarget += "-rpm";
  }

  if (platTarget.includes("-deb-")) {
    platTarget = platTarget.replace("-deb-", "-");
    platTarget += "-deb";
  }

  const downloadData = updateData.platforms[platTarget];

  return jsonResponse({
    version: updateData.version,
    notes: updateData.notes,
    pub_date: updateData.pub_date,
    url: downloadData
      ? (await axios.get(downloadData.url)).data.browser_download_url
      : null,
    signature: downloadData?.signature ?? null,
  });
};
