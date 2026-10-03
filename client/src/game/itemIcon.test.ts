import { describe, expect, it } from 'vitest';
import { hasOwnIcon, itemIcon } from './itemIcon';

describe('itemIcon (item-modal-05)', () => {
  it('returns the drawn icon for the bronze key at every size', () => {
    expect(itemIcon('key:bronze')).toBe('/art/ui/ui_item_key_bronze_01.png');
    expect(itemIcon('key:bronze', '_m')).toBe('/art/ui/ui_item_key_bronze_01_m.png');
    expect(itemIcon('key:bronze', '_s')).toBe('/art/ui/ui_item_key_bronze_01_s.png');
    expect(hasOwnIcon('key:bronze')).toBe(true);
  });

  it('returns the generated Oracle Eye icon (item-icons-01 prototype) at every size', () => {
    expect(itemIcon('oracle-eye', '_s')).toBe('/art/ui/ui_item_oracle_eye_01_s.png');
    expect(hasOwnIcon('oracle-eye')).toBe(true);
  });

  it('falls back to the stand-in bundle for any other item, never a missing file', () => {
    for (const item of ['cloak', 'shield', 'blood-contract', 'key:iron', 'not-an-item']) {
      expect(itemIcon(item)).toBe('/art/ui/ui_item_unknown_01.png');
      expect(itemIcon(item, '_m')).toBe('/art/ui/ui_item_unknown_01_m.png');
      expect(itemIcon(item, '_s')).toBe('/art/ui/ui_item_unknown_01_s.png');
      expect(hasOwnIcon(item)).toBe(false);
    }
  });
});
