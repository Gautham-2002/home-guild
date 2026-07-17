import { createRef } from 'react';
import type { Router } from 'expo-router';

/**
 * Global navigation reference — allows the API interceptor to navigate
 * to the auth screen on token expiry without access to a component context.
 *
 * Usage in your root _layout.tsx:
 *   import { navigationRef } from '@kaamwala/api-client';
 *   // expo-router manages navigation internally, so use the exported `router`
 *   // or call `setNavigator(router)` after the root layout mounts.
 */

type NavigationAction = () => void;
let _navigate: NavigationAction | null = null;

export function setNavigateToAuth(fn: NavigationAction): void {
  _navigate = fn;
}

export function navigateToAuth(): void {
  if (_navigate) {
    _navigate();
  } else {
    console.warn('[api-client] navigateToAuth called before setNavigateToAuth');
  }
}
