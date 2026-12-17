import * as fs from "node:fs";
import * as path from "node:path";
import { Logger } from "../../logger";
import type {
  Art,
  ArtAudio,
  ArtImage,
  Artist,
} from "../../../types";
import {
  context,
  ART_DIR,
  AUDIO_CONTENT_DIR,
  CONTENT_DIR,
} from "../utils/context";
import {
  validateImage,
  copyImage,
  generateThumbnail,
  getImageDimensions,
  previewImage,
} from "../utils/image";
import {
  generateSlug,
  generateArtYAML,
  formatYaml,
  isActualCharacter,
  slugExists,
} from "../utils/art";
import { ask, exit } from "../utils/cli";
import { pushToRemote } from "../utils/git";
import { parseCommaSeparated } from "../utils/parse";

type PlacementChoice = "variant" | "gallery" | "new";

type ArtDraft = Omit<Art, "modified_at">;

const IMAGE_EXTENSIONS = new Set([
  ".avif",
  ".bmp",
  ".gif",
  ".jpeg",
  ".jpg",
  ".png",
  ".tif",
  ".tiff",
  ".webp",
]);

const AUDIO_EXTENSIONS = new Set([
  ".aac",
  ".aiff",
  ".alac",
  ".flac",
  ".m4a",
  ".mp3",
  ".ogg",
  ".opus",
  ".wav",
  ".webm",
  ".wma",
]);

type AudioDraft = Omit<ArtAudio, "modified_at"> & {
  _audioSourcePath: string;
  _variantSources: { source: string; destination: string }[];
  _coverSourcePath?: string;
  _coverDestinationPath?: string;
  _coverThumbnailPath?: string;
};

function getMediaKind(filePath: string): "image" | "audio" | null {
  const extension = path.extname(filePath).toLowerCase();
  if (IMAGE_EXTENSIONS.has(extension)) return "image";
  if (AUDIO_EXTENSIONS.has(extension)) return "audio";
  return null;
}

function expandMediaPaths(args: string[]): string[] {
  return args.flatMap((arg) => {
    if (!fs.existsSync(arg) || !fs.statSync(arg).isDirectory()) {
      return [arg];
    }

    return fs
      .readdirSync(arg, { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isFile() &&
          getMediaKind(entry.name) !== null,
      )
      .map((entry) => path.join(arg, entry.name))
      .sort((first, second) => first.localeCompare(second));
  });
}

function getPublicUrl(filePath: string): string {
  return (
    "/" +
    path
      .relative("public", filePath)
      .replace(/\\/g, "/")
      .split("/")
      .map(encodeURIComponent)
      .join("/")
  );
}

async function collectAudioMetadata(
  audioPath: string,
  defaultDate: string,
): Promise<AudioDraft> {
  Logger.question("▌ What's the title?");
  const title = await ask({
    required: true,
    validate: (value) => {
      const slug = generateSlug(value);
      if (!slug) return "The title must contain at least one letter or number.";
      return slugExists(slug)
        ? "An art piece with this title already exists."
        : true;
    },
  });
  const slug = generateSlug(title);

  Logger.question("▌ What's the description? (optional)");
  const description = await ask();

  Logger.question("▌ What are the tags? (comma-separated, optional)");
  const tags = parseCommaSeparated(await ask());

  Logger.question(
    "▌ Is this general or character-specific art? Enter character name or leave blank for general.",
  );
  const characterInput = await ask({
    default: "General Art",
    validate: (value) =>
      isActualCharacter(value) ? true : "That character does not exist.",
  });
  const trimmedCharacter = characterInput.trim();
  const isGeneralArt =
    trimmedCharacter.length === 0 ||
    trimmedCharacter.toLowerCase() === "general" ||
    trimmedCharacter.toLowerCase() === "general art";
  const character = isGeneralArt ? undefined : trimmedCharacter;

  Logger.question("▌ Was this made by a different artist? (optional)");
  const artistName = await ask();
  let artist: Artist | undefined;
  if (artistName) {
    Logger.question("▌ Artist link? (optional)");
    const artistLink = await ask({
      validate: (value) => {
        if (!value) return true;
        try {
          new URL(value);
          return true;
        } catch {
          return "Please enter a valid URL or leave blank.";
        }
      },
    });
    artist = { name: artistName, ...(artistLink && { link: artistLink }) };
  }

  const detectedModifiedTime = fs.statSync(audioPath).mtime;
  Logger.question(
    `▌ When was the audio created? (Detected: ${detectedModifiedTime.toLocaleString()}. Leave blank to use this date.)`,
  );
  const createdAtInput = await ask({
    default: defaultDate,
    validate: (value) =>
      isNaN(new Date(value).getTime())
        ? `"${value}" is not a valid date. Try YYYY-MM-DD or leave blank to use the detected date.`
        : true,
  });

  Logger.question("▌ BPM (optional):");
  const bpmInput = await ask({
    validate: (value) =>
      !value || (/^\d+(?:\.\d+)?$/.test(value) && Number(value) > 0)
        ? true
        : "Enter a positive number or leave blank.",
  });

  Logger.question("▌ Genre (optional):");
  const genre = await ask();

  Logger.question("▌ Cover art image path (optional):");
  const coverImagePath = await ask({
    validate: (value) => {
      if (!value) return true;
      if (!fs.existsSync(value)) return `Couldn't find "${value}".`;
      if (!IMAGE_EXTENSIONS.has(path.extname(value).toLowerCase())) {
        return "Please provide a supported image file or leave blank.";
      }
      return true;
    },
  });
  if (coverImagePath && !(await validateImage(coverImagePath))) {
    exit(1);
  }

  Logger.question("▌ Should this be pinned? (y/N)");
  const pinned = (await ask({ default: "N" })).charAt(0).toLowerCase() === "y";

  const audioUrl = getPublicUrl(
    path.join(
      ART_DIR,
      character ? "characters" : "general",
      character ?? "",
      `${slug}${path.extname(audioPath).toLowerCase()}`,
    ),
  );
  const draft: AudioDraft = {
    slug,
    created_at: new Date(createdAtInput).toISOString(),
    title,
    pinned,
    audio_url: audioUrl,
    _audioSourcePath: audioPath,
    _variantSources: [],
  };
  if (description) draft.description = description;
  if (tags.length) draft.tags = tags;
  if (character) draft.character = character;
  if (artist) draft.artist = artist;
  if (bpmInput) draft.bpm = Number(bpmInput);
  if (genre) draft.genre = genre;
  if (coverImagePath) {
    const coverExtension = path.extname(coverImagePath).toLowerCase();
    const coverPath = path.join(
      ART_DIR,
      character ? "characters" : "general",
      character ?? "",
      `${slug}-cover${coverExtension}`,
    );
    const thumbnailPath = path.join(
      ART_DIR,
      character ? "characters" : "general",
      character ?? "",
      "thumbnails",
      `${slug}-cover.webp`,
    );
    draft.cover_image_url = getPublicUrl(coverPath);
    draft.cover_thumbnail_url = getPublicUrl(thumbnailPath);
    draft._coverSourcePath = coverImagePath;
    draft._coverDestinationPath = coverPath;
    draft._coverThumbnailPath = thumbnailPath;
  }

  return draft;
}

async function addAudioItems(audioPaths: string[]): Promise<{
  stagedFiles: string[];
  count: number;
  title?: string;
}> {
  const drafts: AudioDraft[] = [];
  const stagedFiles: string[] = [];
  let currentDraft: AudioDraft | null = null;

  for (const audioPath of audioPaths) {
    Logger.info(`Audio (${Logger.fmtBold(path.basename(audioPath))})`);
    Logger.dim(path.resolve(audioPath));

    if (!currentDraft) {
      currentDraft = await collectAudioMetadata(
        audioPath,
        fs.statSync(audioPath).mtime.toISOString(),
      );
      drafts.push(currentDraft);
      continue;
    }

    Logger.question("▌ Add this as an audio variant or a new audio art item? (variant/new)");
    const choice = await ask({
      validate: (value) => {
        const normalized = value.trim().toLowerCase();
        return normalized.startsWith("v") || normalized.startsWith("n")
          ? true
          : 'Please enter "variant" or "new".';
      },
    });

    if (choice.trim().toLowerCase().startsWith("n")) {
      currentDraft = await collectAudioMetadata(
        audioPath,
        fs.statSync(audioPath).mtime.toISOString(),
      );
      drafts.push(currentDraft);
      continue;
    }

    Logger.question("▌ Enter a name for this audio variant (optional):");
    const label = await ask();
    const variants = currentDraft.variants ?? (currentDraft.variants = []);
    let variantSlug = generateSlug(label || `variant-${variants.length + 1}`);
    if (!variantSlug) variantSlug = `variant-${variants.length + 1}`;
    let suffix = 1;
    while (
      variants.some(
        (variant) =>
          path.parse(decodeURIComponent(variant.audio_url)).name ===
          `${currentDraft!.slug}__${variantSlug}`,
      )
    ) {
      suffix++;
      variantSlug = `${generateSlug(label) || "variant"}-${suffix}`;
    }
    const extension = path.extname(audioPath).toLowerCase();
    const destination = path.join(
      ART_DIR,
      currentDraft.character ? "characters" : "general",
      currentDraft.character ?? "",
      `${currentDraft.slug}__${variantSlug}${extension}`,
    );
    currentDraft._variantSources.push({
      source: audioPath,
      destination,
    });
    variants.push({
      audio_url: getPublicUrl(destination),
      ...(label && { label }),
    });
  }

  const yamlPaths = new Set<string>();
  for (const draft of drafts) {
    const yamlPath = path.join(
      AUDIO_CONTENT_DIR,
      draft.character ? "characters" : "general",
      draft.character ?? "",
      `${draft.slug}.yml`,
    );
    if (
      yamlPaths.has(yamlPath) ||
      (fs.existsSync(yamlPath) && !context.force)
    ) {
      Logger.error(`Audio art with slug "${draft.slug}" already exists.`);
      exit(1);
    }
    yamlPaths.add(yamlPath);
  }

  for (const draft of drafts) {
    const contentDir = path.join(
      AUDIO_CONTENT_DIR,
      draft.character ? "characters" : "general",
      draft.character ?? "",
    );
    const publicDir = path.join(
      ART_DIR,
      draft.character ? "characters" : "general",
      draft.character ?? "",
    );
    const yamlPath = path.join(contentDir, `${draft.slug}.yml`);
    if (!context.dryRun) fs.mkdirSync(publicDir, { recursive: true });

    const filesToCopy = [
      {
        source: draft._audioSourcePath,
        destination: path.join(
          publicDir,
          path.basename(decodeURIComponent(draft.audio_url)),
        ),
      },
      ...draft._variantSources,
    ];

    for (const file of filesToCopy) {
      if (context.dryRun) {
        Logger.warning(
          `[DRYRUN] Would copy ${Logger.fmtBold(file.source)} to ${Logger.fmtBold(file.destination)}`,
        );
      } else {
        fs.copyFileSync(file.source, file.destination);
      }
      stagedFiles.push(file.destination);
    }

    if (draft._coverSourcePath) {
      const coverDestination = draft._coverDestinationPath!;
      const coverThumbnailPath = draft._coverThumbnailPath!;
      await copyImage(draft._coverSourcePath, coverDestination);
      if (!context.dryRun) {
        await generateThumbnail(coverDestination, coverThumbnailPath);
      }
      stagedFiles.push(coverDestination, coverThumbnailPath);
      delete draft._coverSourcePath;
      delete draft._coverDestinationPath;
      delete draft._coverThumbnailPath;
    }

    const {
      _audioSourcePath,
      _variantSources,
      _coverSourcePath,
      _coverDestinationPath,
      _coverThumbnailPath,
      ...metadata
    } = draft;
    const audio: ArtAudio = {
      ...metadata,
      modified_at: new Date().toISOString(),
    };
    if (context.dryRun) {
      Logger.warning(
        `[DRYRUN] Would save audio art metadata to ${Logger.fmtBold(yamlPath)}`,
      );
    } else {
      fs.mkdirSync(contentDir, { recursive: true });
      fs.writeFileSync(yamlPath, formatYaml(audio));
      Logger.success(`Saved audio art metadata to ${Logger.fmtBold(yamlPath)}`);
    }
    stagedFiles.push(yamlPath);
  }

  return { stagedFiles, count: drafts.length, title: drafts[0]?.title };
}

/**
 * Gets a unique ID based on the slug provided or generated from the title.
 * @param images Existing images in the art piece to ensure uniqueness against.
 * @param slug The base slug to use for generating the ID.
 * @param title Optional, will generate a slug from the title instead.
 * @returns The unique ID.
 */
function getImageId(images: ArtImage[], slug: string, title?: string): string {
  const titleSlug = title ? generateSlug(title) : slug;
  let idCandidate = titleSlug;
  let suffix = 1;
  while (images.some((image) => image.id === idCandidate)) {
    suffix++;
    idCandidate = `${titleSlug}-${suffix}`;
  }
  return idCandidate;
}

/**
 * Handles the variant/gallery/new choice.
 * @returns "variant", "gallery", or "new" based on input
 */
async function askPlacementChoice(): Promise<PlacementChoice> {
  Logger.question(
    "▌ Do you want to add this as a variant, gallery image, or create a new art piece? (variant/gallery/new)",
  );
  var choice: string = "";
  await ask({
    validate: (value) => {
      choice = value.trim().toLowerCase().charAt(0);

      return choice === "v" || choice === "g" || choice === "n"
        ? true
        : 'Please enter "variant", "gallery", or "new".';
    },
  });

  switch (choice) {
    case "v":
      return "variant";
    case "g":
      return "gallery";
    case "n":
      return "new";
    default:
      // This should never happen
      throw new Error("Invalid placement choice");
  }
}

/**
 * Collects metadata for an art piece by prompting the user with a series of questions.
 * @param defaultDate The default creation date to use if the user doesn't provide one.
 * @param detectedModifiedTime The modification time detected from the image file, if available.
 * @returns A draft of the art piece metadata.
 */
async function collectArtMetadata(
  defaultDate: string,
  detectedModifiedTime?: Date,
): Promise<ArtDraft> {
  Logger.question("▌ What's the title?");
  const title = await ask({
    required: true,
    validate: (value) =>
      slugExists(generateSlug(value))
        ? "An art piece with this title already exists."
        : true,
  });
  const slug = generateSlug(title);

  Logger.question("▌ What's the description? (optional)");
  const description = await ask();

  Logger.question("▌ What are the tags? (comma-separated, optional)");
  const tagsInput = await ask();
  const tags = parseCommaSeparated(tagsInput);

  Logger.question(
    "▌ Is this general or character-specific art? Enter character name or leave blank for general.",
  );
  const characterInput = await ask({
    default: "General Art",
    validate: (value) =>
      isActualCharacter(value) ? true : "That character does not exist.",
  });
  const trimmedCharacter = characterInput.trim();
  const isGeneralArt =
    trimmedCharacter.length === 0 ||
    trimmedCharacter.toLowerCase() === "general" ||
    trimmedCharacter.toLowerCase() === "general art";
  const character = isGeneralArt ? undefined : trimmedCharacter;

  let related_characters: string[] = [];
  let artist: Artist | undefined;
  if (!isGeneralArt) {
    Logger.question(
      "▌ Any other characters that appear? (comma-separated, optional)",
    );
    let characters: string[] = [];
    const relatedInput = await ask({
      validate: (value) => {
        characters = parseCommaSeparated(value);
        for (const char of characters) {
          if (!isActualCharacter(char)) {
            return `Character "${char}" does not exist.`;
          }
        }
        return true;
      },
    });
    related_characters = characters;

    Logger.question("▌ Was this made by a different artist? (optional)");
    const artistName = await ask();
    if (artistName) {
      Logger.question("▌ Artist link? (optional)");
      const artistLink = await ask({
        validate: (value) => {
          if (!value) return true;
          try {
            new URL(value);
            return true;
          } catch {
            return "Please enter a valid URL or leave blank.";
          }
        },
      });
      artist = { name: artistName, ...(artistLink && { link: artistLink }) };
    }
  }

  Logger.question(
    `▌ When was the image created? ${detectedModifiedTime ? `(Detected: ${detectedModifiedTime.toLocaleString()}. Leave blank to use this date.)` : "(Couldn't detect a modification time. Leave blank to use current time.)"}`,
  );
  const created_at_input = await ask({
    default: defaultDate,
    validate: (value) => {
      const date = new Date(value);
      return isNaN(date.getTime())
        ? `"${value}" is not a valid date. Try YYYY-MM-DD or leave blank to use the detected date.`
        : true;
    },
  });
  const created_at = new Date(created_at_input).toISOString();

  Logger.question("▌ Is this a sketch? (y/N)");
  const sketchInput = await ask({ default: "N" });
  const sketch = sketchInput.charAt(0).toLowerCase() === "y";

  Logger.question("▌ Should this be pinned? (y/N)");
  const pinnedInput = await ask({ default: "N" });
  const pinned = pinnedInput.charAt(0).toLowerCase() === "y";

  Logger.question("▌ Is this NSFW? (y/N)");
  const nsfwInput = await ask({ default: "N" });
  const nsfw = nsfwInput.charAt(0).toLowerCase() === "y";

  const draft: ArtDraft = {
    slug,
    created_at,
    title,
    pinned,
    sketch,
    nsfw,
    images: [],
  };
  if (description) draft.description = description;
  if (tags.length) draft.tags = tags;
  if (character) draft.character = character;
  if (related_characters.length) draft.related_characters = related_characters;
  if (artist) draft.artist = artist;

  return draft;
}

/**
 * Adds a new art piece with one or more images.
 * The first image will be added as the main art piece, and subsequent images
 * can be added as variants or gallery images, or used to create new art pieces.
 * @param args Paths to the image files to add
 */
export async function add(args: string[]) {
  if (args.length === 0) {
    Logger.error("Please provide the path to an image or audio file to add.");
    exit(1);
  }
  const mediaPaths = expandMediaPaths(args);
  if (mediaPaths.length === 0) {
    Logger.error("The provided folder does not contain supported media files.");
    exit(1);
  }
  const unsupportedPath = mediaPaths.find((filePath) => !getMediaKind(filePath));
  if (unsupportedPath) {
    Logger.error(
      `Unsupported file extension for "${unsupportedPath}". Please provide an image or audio file.`,
    );
    exit(1);
  }
  const imagePaths = mediaPaths.filter(
    (filePath) => getMediaKind(filePath) === "image",
  );
  const audioPaths = mediaPaths.filter(
    (filePath) => getMediaKind(filePath) === "audio",
  );
  for (const mediaPath of mediaPaths) {
    if (!fs.existsSync(mediaPath) || !fs.statSync(mediaPath).isFile()) {
      Logger.error(`Couldn't find a file at "${mediaPath}".`);
      exit(1);
    }
  }
  Logger.info(
    `Processing ${mediaPaths.length} item${mediaPaths.length > 1 ? "s" : ""}...`,
  );
  Logger.nl();

  for (const imagePath of imagePaths) {
    if (!(await validateImage(imagePath))) {
      exit(1);
    }
  }

  const imageModifiedTimes = imagePaths.map((imagePath) => {
    return fs.statSync(imagePath).mtime;
  });
  const artDrafts: ArtDraft[] = [];

  let currentDraft: ArtDraft | null = null;
  let lastBaseImageIndex = -1;

  for (let i = 0; i < imagePaths.length; i++) {
    const imagePath = imagePaths[i]!;
    Logger.info(
      `Image #${i + 1} (${Logger.fmtBold(path.basename(imagePath))})`,
    );
    const { width, height } = await getImageDimensions(imagePath);
    Logger.dim(
      `${path.resolve(imagePath)}${width && height ? ` (${width}x${height})` : ""}`,
    );
    previewImage(imagePath);

    if (!currentDraft) {
      const detectedModifiedTime = imageModifiedTimes[i];
      const defaultDate = detectedModifiedTime
        ? detectedModifiedTime.toISOString()
        : new Date().toISOString();
      currentDraft = await collectArtMetadata(
        defaultDate,
        detectedModifiedTime,
      );
      artDrafts.push(currentDraft);
      lastBaseImageIndex = -1;
    }

    let placement: PlacementChoice = "gallery";
    if (i > 0) {
      placement = await askPlacementChoice();
      if (placement === "new") {
        const detectedModifiedTime = imageModifiedTimes[i];
        const defaultDate = detectedModifiedTime
          ? detectedModifiedTime.toISOString()
          : new Date().toISOString();
        currentDraft = await collectArtMetadata(
          defaultDate,
          detectedModifiedTime,
        );
        artDrafts.push(currentDraft);
        lastBaseImageIndex = -1;
        placement = "gallery";
      }
    }

    const draft = currentDraft;
    if (!draft) {
      Logger.error("Failed to initialize art metadata.");
      exit(1);
    }

    if (placement === "variant") {
      const baseImage = draft.images[lastBaseImageIndex];
      if (!baseImage) {
        Logger.warning(
          "No gallery image exists in this art piece yet. Adding as a gallery image instead.",
        );
      } else {
        if (!baseImage.variants) baseImage.variants = [];

        Logger.question("▌ Enter a name for this variant:");
        const label = await ask();

        Logger.question("▌ Enter alt text for this variant (optional):");
        const alt = await ask();

        baseImage.variants.push({
          image_url: path.join("/art", draft.slug, path.basename(imagePath)),
          label: label || undefined,
          alt: alt || undefined,
        });
        continue;
      }
    }

    Logger.question("▌ Image title (optional):");
    const imageTitle = await ask();

    Logger.question("▌ Enter alt text for this image (optional):");
    const imageAlt = await ask();

    const id = getImageId(draft.images, draft.slug, imageTitle || undefined);
    draft.images.push({
      id,
      title: imageTitle || undefined,
      image_url: path.join("/art", draft.slug, path.basename(imagePath)),
      alt: imageAlt || undefined,
    });
    lastBaseImageIndex = draft.images.length - 1;
  }

  if (artDrafts.some((draft) => draft.images.length === 0)) {
    Logger.error("One of the art pieces has no images.");
    exit(1);
  }

  // Map original basenames to full source paths for lookup
  const sourceMap = new Map<string, string[]>();
  for (const arg of imagePaths) {
    const basename = path.basename(arg);
    const existing = sourceMap.get(basename);
    if (existing) {
      existing.push(arg);
    } else {
      sourceMap.set(basename, [arg]);
    }
  }

  const yamlPaths = new Set<string>();
  for (const draft of artDrafts) {
    const isCharacter = !!draft.character;
    const yamlPath = isCharacter
      ? path.join(
          CONTENT_DIR,
          "characters",
          draft.character!,
          `${draft.slug}.yml`,
        )
      : path.join(CONTENT_DIR, "general", `${draft.slug}.yml`);

    if (yamlPaths.has(yamlPath) || fs.existsSync(yamlPath)) {
      Logger.error(
        `Art with slug "${draft.slug}" already exists at ${yamlPath}`,
      );
      exit(1);
    }
    yamlPaths.add(yamlPath);
  }

  // Copy images, generate thumbnails, and replace placeholder URLs
  const stagedFiles: string[] = [];

  for (const draft of artDrafts) {
    const isCharacter = !!draft.character;
    const basePublicDir = isCharacter
      ? path.join(ART_DIR, "characters", draft.character!)
      : path.join(ART_DIR, "general");
    const thumbsDir = path.join(basePublicDir, "thumbnails");
    const yamlPath = isCharacter
      ? path.join(
          CONTENT_DIR,
          "characters",
          draft.character!,
          `${draft.slug}.yml`,
        )
      : path.join(CONTENT_DIR, "general", `${draft.slug}.yml`);

    if (!context.dryRun) {
      fs.mkdirSync(basePublicDir, { recursive: true });
      fs.mkdirSync(thumbsDir, { recursive: true });
    }

    for (const img of draft.images) {
      const srcBasename = path.basename(img.image_url);
      const sourceCandidates = sourceMap.get(srcBasename) ?? [];
      if (sourceCandidates.length === 0) {
        Logger.error(
          `Could not find source file for ${Logger.fmtBold(srcBasename)}`,
        );
        exit(1);
      }
      if (sourceCandidates.length > 1) {
        Logger.error(
          `Multiple source files share the same filename ${Logger.fmtBold(srcBasename)}. Please use unique filenames.`,
        );
        exit(1);
      }
      const sourcePath = sourceCandidates[0]!;
      const ext = path.extname(sourcePath);
      const dest = path.join(basePublicDir, `${img.id}${ext}`);
      await copyImage(sourcePath, dest);

      const thumbDest = path.join(thumbsDir, `${img.id}.webp`);
      if (!context.dryRun) {
        await generateThumbnail(dest, thumbDest);
      }
      stagedFiles.push(dest, thumbDest);

      img.image_url =
        "/" +
        dest
          .replace(/\\/g, "/")
          .replace(/^public\//, "")
          .split("/")
          .map(encodeURIComponent)
          .join("/");
      img.thumbnail_url =
        "/" +
        thumbDest
          .replace(/\\/g, "/")
          .replace(/^public\//, "")
          .split("/")
          .map(encodeURIComponent)
          .join("/");

      if (img.variants) {
        for (let v = 0; v < img.variants.length; v++) {
          const variant = img.variants[v]!;
          const varSrcBasename = path.basename(variant.image_url);
          const varSourceCandidates = sourceMap.get(varSrcBasename) ?? [];
          if (varSourceCandidates.length === 0) {
            Logger.error(
              `Could not find source file for variant ${Logger.fmtBold(varSrcBasename)}`,
            );
            exit(1);
          }
          if (varSourceCandidates.length > 1) {
            Logger.error(
              `Multiple source files share the same filename ${Logger.fmtBold(varSrcBasename)}. Please use unique filenames.`,
            );
            exit(1);
          }
          const varSourcePath = varSourceCandidates[0]!;
          const varExt = path.extname(varSourcePath);
          const varSlug = generateSlug(variant.label || `variant-${v + 1}`);
          const varDest = path.join(
            basePublicDir,
            `${img.id}__${varSlug}${varExt}`,
          );
          await copyImage(varSourcePath, varDest);

          const varThumbDest = path.join(
            thumbsDir,
            `${img.id}__${varSlug}.webp`,
          );
          if (!context.dryRun) {
            await generateThumbnail(varDest, varThumbDest);
          }
          stagedFiles.push(varDest, varThumbDest);

          variant.image_url =
            "/" +
            varDest
              .replace(/\\/g, "/")
              .replace(/^public\//, "")
              .split("/")
              .map(encodeURIComponent)
              .join("/");
          variant.thumbnail_url =
            "/" +
            varThumbDest
              .replace(/\\/g, "/")
              .replace(/^public\//, "")
              .split("/")
              .map(encodeURIComponent)
              .join("/");
        }
      }
    }

    const art: Art = {
      slug: draft.slug,
      created_at: draft.created_at,
      modified_at: new Date().toISOString(),
      title: draft.title,
      pinned: draft.pinned,
      sketch: draft.sketch,
      nsfw: draft.nsfw,
      images: draft.images,
    };
    if (draft.description) art.description = draft.description;
    if (draft.tags?.length) art.tags = draft.tags;
    if (draft.character) art.character = draft.character;
    if (draft.related_characters?.length)
      art.related_characters = draft.related_characters;
    if (draft.artist) art.artist = draft.artist;

    generateArtYAML(art, yamlPath);
    stagedFiles.push(yamlPath);
  }

  const audioResult = await addAudioItems(audioPaths);
  stagedFiles.push(...audioResult.stagedFiles);

  if (context.shouldCommit) {
    const total = artDrafts.length + audioResult.count;
    const pushMessage =
      total === 1
        ? `Upload "${artDrafts[0]?.title ?? audioResult.title ?? "art"}"`
        : `Upload ${total} art pieces`;
    await pushToRemote(stagedFiles, pushMessage);
  }
  exit(0);
}
