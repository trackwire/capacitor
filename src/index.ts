import { Capacitor, registerPlugin } from '@capacitor/core';
import type { ConsentCategory, ConsentGate, ConsentManager, Tracker, TrackingParams } from '@trackwire/core';

declare module '@trackwire/nuxt' {
  interface ModuleOptions {
    capacitor?: CapacitorConfig
  }
}

export type TrackingPermissionRequest = () => Promise<boolean>;

export interface AppTrackingTransparencyOptions {
  category?: ConsentCategory
  request?: TrackingPermissionRequest
}

export interface CapacitorConfig {
  category?: ConsentCategory
  platformParam?: string | false
}

interface AppTrackingTransparencyPlugin {
  requestPermission: () => Promise<{ status: string }>
}

let appTrackingTransparency: AppTrackingTransparencyPlugin | undefined;

export class AppTrackingTransparencyGate implements ConsentGate {
  private readonly category: ConsentCategory;
  private readonly request: TrackingPermissionRequest;
  private allowed = false;
  private accepted = false;

  constructor({ category = 'marketing', request = requestPermission }: AppTrackingTransparencyOptions = {}) {
    this.category = category;
    this.request = request;
  }

  allows(category: ConsentCategory): boolean {
    return category !== this.category || this.allowed;
  }

  connect(consent: ConsentManager): void {
    if (Capacitor.getPlatform() !== 'ios') {
      this.allowed = true;
      return;
    }

    consent.onUpdate(() => {
      const accepted = consent.isAccepted(this.category);
      if (accepted && !this.accepted) void this.ask(consent);
      this.accepted = accepted;
    });
  }

  private async ask(consent: ConsentManager): Promise<void> {
    try {
      this.allowed = await this.request();
    }
    catch {
      this.allowed = false;
    }

    consent.refresh();
  }
}

export function platformParams(name = 'app_platform'): () => TrackingParams {
  const platform = Capacitor.getPlatform();

  return () => ({ [name]: platform });
}

export function setupCapacitor(tracker: Tracker, { category, platformParam = 'app_platform' }: CapacitorConfig = {}): void {
  tracker.consent.addGate(new AppTrackingTransparencyGate({ category }));
  if (platformParam) tracker.shareParams(platformParams(platformParam));
}

async function requestPermission(): Promise<boolean> {
  appTrackingTransparency ??= registerPlugin<AppTrackingTransparencyPlugin>('AppTrackingTransparency');
  const { status } = await appTrackingTransparency.requestPermission();

  return status === 'authorized';
}
