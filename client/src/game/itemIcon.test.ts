import { describe, expect, it } from 'vitest';
import { hasOwnIcon, itemIcon } from './itemIcon';

describe('itemIcon (item-modal-05)', () => {
  it('returns the drawn icon for the Shortcut Rune (the bronze key icon stands in until barrier-05)', () => {
    expect(itemIcon('rune:shortcut')).toBe('/art/ui/ui_item_key_bronze_01.png');
    expect(hasOwnIcon('rune:shortcut')).toBe(true);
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
