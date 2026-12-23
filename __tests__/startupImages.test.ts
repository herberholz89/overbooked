import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

import { STARTUP_SCREENS, startupImagePath, startupMedia } from '@/theme/startupImages';

test('every startup screen has its image at full pixel size', () => {
  for (const screen of STARTUP_SCREENS) {
    const file = join(__dirname, '../public', startupImagePath(screen));
    expect(existsSync(file)).toBe(true);
    const bytes = readFileSync(file);
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([screen.width * screen.ratio, screen.height * screen.ratio]);
  }
});

test('the media query names the screen in portrait', () => {
  expect(startupMedia({ width: 402, height: 874, ratio: 3 })).toBe(
    'screen and (device-width: 402px) and (device-height: 874px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)',
  );
});
