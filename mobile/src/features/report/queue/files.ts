import { Directory, File, Paths } from "expo-file-system";

/** Documents, not the cache: the system may empty the cache before the report is sent. */
const folder = (key: string) => new Directory(Paths.document, "queue", key);

/** Copies a chosen photo or video into the report's folder and returns its name there. */
export async function keepFile(key: string, localId: string, uri: string): Promise<string> {
  const target = folder(key);
  target.create({ intermediates: true, idempotent: true });
  const source = new File(uri);
  const name = `${localId}${source.extension}`;
  await source.copy(new File(target, name), { overwrite: true });
  return name;
}

export const keptUri = (key: string, name: string): string => new File(folder(key), name).uri;

export function dropFiles(key: string): void {
  const target = folder(key);
  if (target.exists) {
    target.delete();
  }
}
