import { useQuery } from "@tanstack/react-query";

import { origin } from "@/lib/api";

/** The API's version from its public build information, or undefined until it is known. */
export async function fetchServerVersion(): Promise<string | undefined> {
  const response = await fetch(`${origin}/actuator/info`);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const info = (await response.json()) as { build?: { version?: string } };
  return info.build?.version;
}

export const useServerVersion = () =>
  useQuery({ queryKey: ["server-version"], queryFn: fetchServerVersion, staleTime: 10 * 60_000 });
