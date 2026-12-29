import { File } from "expo-file-system";

export function readPhotoFileTime(uri: string): number | null {
  try {
    const file = new File(uri);
    const created = file.creationTime;
    if (typeof created === "number" && created > 0) {
      return created;
    }

    const modified = file.lastModified;
    if (typeof modified === "number" && modified > 0) {
      return modified;
    }
  } catch {
    return null;
  }

  return null;
}
