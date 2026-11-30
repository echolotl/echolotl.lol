import sharp from "sharp";
import { spawn } from "node:child_process";
import { pathToFileURL } from "node:url";
import { Logger } from "../../logger";
import * as fs from "node:fs";
import * as path from "node:path";
import { context } from "./context";

export async function validateImage(filePath: string): Promise<boolean> {
  if (!fs.existsSync(filePath)) {
    Logger.error(`Couldn't find "${filePath}"`);
    return false;
  }

  try {
    await sharp(filePath).metadata();
  } catch (error) {
    Logger.error(`Invalid image file at "${filePath}"`);
    return false;
  }

  return true;
}

export async function getImageDimensions(
  filePath: string,
): Promise<{ width?: number; height?: number }> {
  const metadata = await sharp(filePath).metadata();
  return { width: metadata.width, height: metadata.height };
}

export function previewImage(filePath: string): void {
  // Open ms-photos
  const isWindows = process.platform === "win32";
  if (isWindows) {
    const command = "cmd.exe";
    const args = [
      "/c",
      "start",
      "",
      `ms-photos:viewer?fileName=${encodeURIComponent(path.resolve(filePath))}`,
    ];
    const previewProcess = spawn(command, args, {
      detached: true,
      stdio: "ignore",
    });
    previewProcess.unref();
  } else {
    Logger.warning("Preview is only supported on Windows with ms-photos.");
  }
}

export async function copyImage(
  source: string,
  destination: string,
): Promise<void> {
  if (!(await validateImage(source))) return;
  if (context.dryRun) {
    Logger.warning(
      `[DRYRUN] Would copy ${Logger.fmtBold(source)} to ${Logger.fmtBold(destination)}`,
    );
    return;
  }
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
  Logger.info(
    `Copied image from ${Logger.fmtBold(source)} to ${Logger.fmtBold(destination)}`,
  );
}

export async function generateThumbnail(
  imagePath: string,
  thumbnailPath: string,
): Promise<void> {
  fs.mkdirSync(path.dirname(thumbnailPath), { recursive: true });
  await sharp(imagePath)
    .rotate()
    .resize(600, 1800, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 85 })
    .toFile(thumbnailPath);
}
