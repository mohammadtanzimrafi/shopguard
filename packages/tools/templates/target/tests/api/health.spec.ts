import { expect, meta, test } from '@shopguard/core';

test(
  'the app answers on its health path',
  meta({ story: 'US-33', tags: ['@api', '@smoke'] }),
  async ({ request, target }) => {
    const response = await request.get(target.sut.healthPath);

    expect(response.ok()).toBe(true);
  },
);
