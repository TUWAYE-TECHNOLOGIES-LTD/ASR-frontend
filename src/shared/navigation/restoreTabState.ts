import type { NavigationAction, ParamListBase, Router, TabNavigationState } from '@react-navigation/native';
// Keep Expo 6's replace-as-tab-navigation behavior when using its layout adapter.
import { tabRouterOverride } from 'expo-router/build/layouts/TabRouter';

/**
 * core 7.15.1 can consume nested route params before committing parent state
 * during a concurrent render. routers 7.5.3 then dereferences undefined.stale.
 * Use the navigator's own initial state only when no state exists. Preserve
 * normal hydration, history and deep links for every supplied state.
 * Scoped to app tabs; no dependency patches or persisted-user-data resets.
 * Upstream report: react-navigation/react-navigation#13011.
 */
export function restoreTabState<Action extends NavigationAction>(
  original: Router<TabNavigationState<ParamListBase>, Action>,
): Partial<Router<TabNavigationState<ParamListBase>, Action>> {
  return {
    ...tabRouterOverride(original),
    getRehydratedState(state, options) {
      return state == null
        ? original.getInitialState(options)
        : original.getRehydratedState(state, options);
    },
  };
}
