import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomEvent, Tracker } from '@trackwire/core';
import type { ConsentCategory } from '@trackwire/core';
import { FakeConsentDriver, FakeScriptLoader } from '@trackwire/core/testing';
import { AppTrackingTransparencyGate, setupCapacitor } from '../src';
import type { CapacitorConfig } from '../src';

const capacitor = vi.hoisted(() => ({
  platform: 'ios',
  requestPermission: vi.fn<() => Promise<{ status: string }>>(),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => capacitor.platform },
  registerPlugin: () => ({ requestPermission: capacitor.requestPermission }),
}));

function makeTracker(accepted: string[], config?: CapacitorConfig) {
  const consent = new FakeConsentDriver(accepted);
  const tracker = new Tracker({}, new FakeScriptLoader());

  tracker.consent.extend('none', () => consent);
  setupCapacitor(tracker, config);
  tracker.boot();

  return { tracker, consent };
}

function granted(tracker: Tracker, category: ConsentCategory): boolean {
  return tracker.consent.isGranted(category);
}

function flush(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0));
}

describe('AppTrackingTransparencyGate', () => {
  beforeEach(() => {
    capacitor.platform = 'ios';
    capacitor.requestPermission.mockReset().mockResolvedValue({ status: 'authorized' });
  });

  it.each(['web', 'android'])('leaves marketing to consent alone on %s', (platform) => {
    capacitor.platform = platform;
    const { tracker } = makeTracker(['necessary', 'marketing']);

    expect(granted(tracker, 'marketing')).toBe(true);
    expect(capacitor.requestPermission).not.toHaveBeenCalled();
  });

  it('asks for permission on iOS once marketing is accepted', async () => {
    const { tracker, consent } = makeTracker(['necessary', 'analytics']);
    expect(capacitor.requestPermission).not.toHaveBeenCalled();

    consent.change(['necessary', 'analytics', 'marketing']);
    expect(granted(tracker, 'marketing')).toBe(false);
    await flush();

    expect(capacitor.requestPermission).toHaveBeenCalledOnce();
    expect(granted(tracker, 'marketing')).toBe(true);
    expect(granted(tracker, 'analytics')).toBe(true);
  });

  it('asks again on launch when marketing was accepted before', async () => {
    const { tracker } = makeTracker(['necessary', 'marketing']);
    await flush();

    expect(capacitor.requestPermission).toHaveBeenCalledOnce();
    expect(granted(tracker, 'marketing')).toBe(true);
  });

  it('starts the scripts that wait for marketing once permission is given', async () => {
    const { tracker, consent } = makeTracker(['necessary']);
    const loaded = vi.fn();
    void tracker.consent.whenGranted('marketing').then(loaded);

    consent.change(['necessary', 'marketing']);
    await flush();

    expect(loaded).toHaveBeenCalledOnce();
  });

  it.each([
    ['denied', () => capacitor.requestPermission.mockResolvedValue({ status: 'denied' })],
    ['restricted', () => capacitor.requestPermission.mockResolvedValue({ status: 'restricted' })],
    ['not available', () => capacitor.requestPermission.mockRejectedValue(new Error('"AppTrackingTransparency" plugin is not implemented on ios'))],
  ])('keeps marketing off when permission is %s', async (_, respond) => {
    respond();
    const { tracker, consent } = makeTracker(['necessary']);

    consent.change(['necessary', 'marketing']);
    await flush();

    expect(granted(tracker, 'marketing')).toBe(false);
  });

  it('asks only when marketing turns on', async () => {
    const { consent } = makeTracker(['necessary']);

    consent.change(['necessary', 'marketing']);
    consent.change(['necessary', 'marketing', 'analytics']);
    await flush();
    consent.change(['necessary']);
    consent.change(['necessary', 'marketing']);
    await flush();

    expect(capacitor.requestPermission).toHaveBeenCalledTimes(2);
  });

  it('gates another category and uses the given request', async () => {
    const request = vi.fn(async () => true);
    const tracker = new Tracker({}, new FakeScriptLoader());
    const consent = new FakeConsentDriver(['necessary', 'analytics', 'marketing']);

    tracker.consent.extend('none', () => consent);
    tracker.consent.addGate(new AppTrackingTransparencyGate({ category: 'analytics', request }));
    tracker.boot();

    expect(granted(tracker, 'analytics')).toBe(false);
    expect(granted(tracker, 'marketing')).toBe(true);
    await flush();

    expect(request).toHaveBeenCalledOnce();
    expect(capacitor.requestPermission).not.toHaveBeenCalled();
    expect(granted(tracker, 'analytics')).toBe(true);
  });
});

describe('setupCapacitor', () => {
  beforeEach(() => {
    capacitor.platform = 'android';
  });

  function sharedParams(config?: CapacitorConfig) {
    const { tracker } = makeTracker(['necessary'], config);
    const params: unknown[] = [];

    tracker.events.listen(CustomEvent, event => params.push(event.params));
    tracker.dispatch('story.open');

    return params[0];
  }

  it('adds the platform to every event', () => {
    expect(sharedParams()).toEqual({ app_platform: 'android' });
  });

  it('uses the configured parameter name or none', () => {
    expect(sharedParams({ platformParam: 'platform' })).toEqual({ platform: 'android' });
    expect(sharedParams({ platformParam: false })).toEqual({});
  });
});
