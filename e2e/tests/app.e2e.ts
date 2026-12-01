import { setupBrowserHooks, getBrowserState } from './utils';

describe('App test', function () {
  setupBrowserHooks();
  jasmine.DEFAULT_TIMEOUT_INTERVAL = 30000;
  
  it('is running', async function () {
    const { page } = getBrowserState();
    const element = await page.locator('::-p-text(my-video-chat)').wait();

    expect(element).not.toBeNull();
  });
});
