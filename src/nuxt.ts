import { defineNuxtModule } from '@nuxt/kit';
import type {} from '@trackwire/nuxt';

export default defineNuxtModule({
  meta: {
    name: '@trackwire/capacitor',
  },
  moduleDependencies: {
    '@trackwire/nuxt': {},
  },
  setup(_, nuxt) {
    nuxt.hook('tracking:drivers', (manifest) => {
      manifest.setup({ from: '@trackwire/capacitor', name: 'setupCapacitor', config: 'capacitor' });
    });
  },
});
