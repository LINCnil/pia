import { TranslateService } from '@ngx-translate/core';
import { IntrojsService } from './introjs.service';

describe('IntrojsService onboarding', () => {
  let service: IntrojsService;
  let fixture: HTMLElement;

  const waitFor = async (selector: string): Promise<HTMLElement> => {
    for (let attempt = 0; attempt < 100; attempt++) {
      const element = document.querySelector<HTMLElement>(selector);
      if (element) {
        return element;
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error(`Element not found: ${selector}`);
  };

  beforeEach(() => {
    const translate = jasmine.createSpyObj<TranslateService>(
      'TranslateService',
      ['instant']
    );
    translate.instant.and.callFake((key: string) => key);
    service = new IntrojsService(translate);
    fixture = document.createElement('div');
    document.body.appendChild(fixture);
  });

  afterEach(() => {
    document.querySelector<HTMLElement>('.introjs-skipbutton')?.click();
    fixture.remove();
    localStorage.removeItem('onboardingDashboardConfirmed');
    localStorage.removeItem('onboardingEntryConfirmed');
  });

  it('advances the dashboard tour and records its dismissal', async () => {
    fixture.innerHTML = `
      <div class="pia-newBlock-item front"></div>
      <div id="cardsSwitch" class="pia-cardsBlock pia-editBlock back"></div>
    `;
    service.start('dashboard');

    await waitFor('.pia-onboarding-dashboard-1');
    expect(
      document.querySelector('.introjs-tooltiptext .pia-onboarding-title')
    ).not.toBeNull();
    expect(
      getComputedStyle(document.querySelector('.introjs-tooltiptext')).padding
    ).toBe('0px');
    const skip = await waitFor('.introjs-skipbutton');
    const next = await waitFor('.introjs-nextbutton');
    expect(skip.getBoundingClientRect().right).toBeLessThan(
      next.getBoundingClientRect().left
    );
    const skipBounds = skip.getBoundingClientRect();
    const nextBounds = next.getBoundingClientRect();
    expect(skipBounds.top + skipBounds.height / 2).toBeCloseTo(
      nextBounds.top + nextBounds.height / 2,
      0
    );
    expect(
      getComputedStyle(next.closest('.introjs-tooltipbuttons')).borderTopWidth
    ).toBe('0px');
    next.click();
    await waitFor('.pia-onboarding-dashboard-2');
    expect(
      fixture.querySelector('#cardsSwitch').classList.contains('flipped')
    ).toBeTrue();

    (await waitFor('.introjs-skipbutton')).click();
    await waitForExit('onboardingDashboardConfirmed');
  });

  it('advances the entry tour and restores the sidebar on exit', async () => {
    fixture.innerHTML = `
      <div class="pia-sectionsBlock"></div>
      <div class="pia-rightSidebarBlock"></div>
    `;
    const views: string[] = [];
    service.entrySideViewChange.subscribe((view) => views.push(view));
    service.start('entry');

    await waitFor('.pia-onboarding-entry-1');
    for (let step = 2; step <= 7; step++) {
      (await waitFor('.introjs-nextbutton')).click();
      await waitFor(`.pia-onboarding-entry-${step}`);
    }
    expect(views).toContain('export');

    (await waitFor('.introjs-donebutton')).click();
    await waitForExit('onboardingEntryConfirmed');
    expect(views[views.length - 1]).toBe('knowledge');
  });

  async function waitForExit(key: string): Promise<void> {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (localStorage.getItem(key) === 'true') {
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error(`Tour did not exit: ${key}`);
  }
});
