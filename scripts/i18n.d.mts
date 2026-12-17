export function scan(): {
  missing: Array<{ key: string; file: string }>;
  empty: string[];
  unused: string[];
  duplicates: string[];
};
