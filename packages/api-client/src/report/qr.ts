/**
 * Finds the label code in what a QR scan returned: the bare code (`E-7KQ2MZP9HX`) or a link that
 * ends with it (`https://isg.example.com/r/E-7KQ2MZP9HX`, see QR_BASE_URL). Codes use letters
 * and digits that cannot be mistaken for each other.
 */
const CODE = /(?:^|\/)([LE]-[2-9A-HJKMNP-Z]{10})\/?(?:[?#].*)?$/i;

export function parseQrCode(text: string): string | null {
  const match = CODE.exec(text.trim());
  return match ? match[1].toUpperCase() : null;
}
