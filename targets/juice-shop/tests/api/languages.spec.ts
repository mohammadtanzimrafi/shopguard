import { meta } from '@shopguard/core';
import { expect, test } from '../../fixtures';
import juiceShop from '../../target';

test.describe('Languages API', () => {
  test(
    'the shop offers every language the target pack declares',
    meta({ story: 'US-31', tags: ['@api', '@i18n'] }),
    async ({ api }) => {
      const guest = await api('guest');

      const offered = await guest.admin.languages();

      expect(offered.map((language) => language.key)).toEqual(
        expect.arrayContaining([...juiceShop.capabilities.languages]),
      );
    },
  );
});
