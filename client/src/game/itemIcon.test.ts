import { describe, expect, it } from 'vitest';
import { hasOwnIcon, itemIcon } from './itemIcon';

describe('itemIcon (item-modal-05)', () => {
  it('returns the drawn icon for the Vault Rune; the retired Shortcut Rune has none', () => {
    expect(itemIcon('rune:vault')).toBe('/art/ui/ui_item_rune_vault_01.png');
    expect(hasOwnIcon('rune:vault')).toBe(true);
    expect(hasOwnIcon('rune:shortcut')).toBe(false);
  });

  it('returns the Oracle Eye icon (item-icons-01 prototype)', () => {
    expect(itemIcon('oracle-eye')).toBe('/art/ui/ui_item_oracle_eye_01.png');
    expect(hasOwnIcon('oracle-eye')).toBe(true);
  });

  it('falls back to the stand-in bundle for any other item, never a missing file', () => {
    for (const item of ['not-an-item', 'key:mithril']) {
      expect(itemIcon(item)).toBe('/art/ui/ui_item_unknown_01.png');
      expect(hasOwnIcon(item)).toBe(false);
    }
  });
});
