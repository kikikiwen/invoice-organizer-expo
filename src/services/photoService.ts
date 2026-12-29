import * as FileSystem from "expo-file-system/legacy";

import { PHOTO_EXTENSIONS } from "../constants/media";
import { listDirectoryFiles } from "../storage/listDirectoryFiles";
import { deleteTempFile } from "../storage/deleteTempFile";
import { ensurePhotosDir, photosDir } from "../storage/paths";
import { readPhotoFileTime } from "../storage/readPhotoFileTime";
import { measureAsync } from "../utils/perf";
import type { InvoicePhoto } from "../types/invoice";
import { photoFileName } from "../utils/fileNames";
import {
  comparePhotosByEnteredAt,
  parsePhotoEnteredAt,
  type PhotoOrderKey,
} from "../utils/photoOrder";
import { compressForSave } from "./imageCompression";

function toInvoicePhoto(uri: string): InvoicePhoto {
  const name = uri.split("/").pop() ?? uri;
  return { id: name, uri, name };
}

function photoOrderKey(uri: string, name: string): PhotoOrderKey {
  const parsed = parsePhotoEnteredAt(name);
  if (parsed?.precise) {
    return parsed;
  }

  const fileTime = readPhotoFileTime(uri);
  return {
    enteredAtMs: fileTime ?? parsed?.enteredAtMs ?? 0,
    sequence: parsed?.sequence ?? 0,
    precise: fileTime != null,
  };
}

export async function listPhotos(): Promise<InvoicePhoto[]> {
  return measureAsync("listPhotos", async () => {
    await ensurePhotosDir();
    const uris = await listDirectoryFiles(photosDir(), PHOTO_EXTENSIONS);
    return uris
      .map((uri) => {
        const photo = toInvoicePhoto(uri);
        return { photo, order: photoOrderKey(uri, photo.name) };
      })
      .sort((left, right) => {
        const byTime = comparePhotosByEnteredAt(left.order, right.order);
        if (byTime !== 0) {
          return byTime;
        }
        return right.photo.name.localeCompare(left.photo.name);
      })
      .map((entry) => entry.photo);
  });
}

export async function savePhoto(captureUri: string): Promise<void> {
  const enteredAt = new Date();
  await ensurePhotosDir();
  const compressedUri = await compressForSave(captureUri);
  let destination = `${photosDir()}${photoFileName(enteredAt)}`;
  while ((await FileSystem.getInfoAsync(destination)).exists) {
    destination = `${photosDir()}${photoFileName(enteredAt)}`;
  }
  try {
    await FileSystem.copyAsync({ from: compressedUri, to: destination });
  } finally {
    await deleteTempFile(compressedUri);
  }
}

export async function deletePhotos(photos: InvoicePhoto[]): Promise<void> {
  await Promise.all(
    photos.map((photo) =>
      FileSystem.deleteAsync(photo.uri, { idempotent: true }),
    ),
  );
}
