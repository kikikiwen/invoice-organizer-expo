const PRECISE_PHOTO_NAME = /_(\d{8})_(\d{9})_(\d+)\.[^.]+$/;
const LEGACY_PHOTO_NAME = /_(\d{8})_(\d{6})(?:_|\.)/;

export type PhotoOrderKey = {
  enteredAtMs: number;
  sequence: number;
  precise: boolean;
};

function pad(value: number, width = 2): string {
  return String(value).padStart(width, "0");
}

function localStampToMs(datePart: string, timePart: string): number {
  const year = Number(datePart.slice(0, 4));
  const month = Number(datePart.slice(4, 6));
  const day = Number(datePart.slice(6, 8));
  const hour = Number(timePart.slice(0, 2));
  const minute = Number(timePart.slice(2, 4));
  const second = Number(timePart.slice(4, 6));
  const millisecond = timePart.length >= 9 ? Number(timePart.slice(6, 9)) : 0;
  return new Date(
    year,
    month - 1,
    day,
    hour,
    minute,
    second,
    millisecond,
  ).getTime();
}

export function photoTimestamp(date = new Date()): string {
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_` +
    `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}` +
    `${pad(date.getMilliseconds(), 3)}`
  );
}

export function parsePhotoEnteredAt(name: string): PhotoOrderKey | null {
  const precise = name.match(PRECISE_PHOTO_NAME);
  if (precise) {
    return {
      enteredAtMs: localStampToMs(precise[1], precise[2]),
      sequence: Number(precise[3]),
      precise: true,
    };
  }

  const legacy = name.match(LEGACY_PHOTO_NAME);
  if (!legacy) {
    return null;
  }

  return {
    enteredAtMs: localStampToMs(legacy[1], `${legacy[2]}000`),
    sequence: 0,
    precise: false,
  };
}

export function comparePhotosByEnteredAt(
  left: PhotoOrderKey,
  right: PhotoOrderKey,
): number {
  if (left.enteredAtMs !== right.enteredAtMs) {
    return right.enteredAtMs - left.enteredAtMs;
  }
  if (left.sequence !== right.sequence) {
    return right.sequence - left.sequence;
  }
  return 0;
}
