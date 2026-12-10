export type Strength = 0 | 1 | 2 | 3 | 4;

/**
 * A rough guide shown under the new password field: length counts most, then the mix of
 * character kinds. The API enforces the real rule (10 to 72 characters).
 */
export function passwordStrength(password: string): Strength {
  if (password.length < 10) {
    return password.length === 0 ? 0 : 1;
  }
  const kinds = [/[a-zçğıöşü]/, /[A-ZÇĞİÖŞÜ]/, /\d/, /[^\p{L}\d]/u].filter((r) =>
    r.test(password),
  ).length;
  let score = 1 + (password.length >= 14 ? 1 : 0) + (kinds >= 3 ? 1 : 0) + (kinds === 4 ? 1 : 0);
  if (/^(.)\1+$/.test(password)) {
    score = 1;
  }
  return Math.min(score, 4) as Strength;
}
