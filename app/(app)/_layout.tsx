import React, { useContext } from 'react';
import { withLayoutContext } from 'expo-router';
import { createBottomTabNavigator, type BottomTabNavigationOptions, type BottomTabNavigationEventMap } from '@react-navigation/bottom-tabs';
import type { ParamListBase, TabNavigationState } from '@react-navigation/native';
import { useWindowDimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthGuard } from '../../components/auth/AuthGuard';
import { OfflineBanner } from '../../components/ui/OfflineBanner';
import { ExperienceBoundary, LearningProfileContext } from '../../src/features/learning/components/ExperienceBoundary';
import { PracticeTourProvider, TourAnchor, TourHost } from '../../src/features/learning/components/PracticeTour';
import { APP_ROUTES, primaryNavigation } from '../../src/features/learning/model/navigation';
import { restoreTabState } from '../../src/shared/navigation/restoreTabState';

// Expo 6's public Tabs replaces UNSTABLE_router supplied by callers. Its layout
// adapter lets us compose Expo's own tab behavior with the hydration fallback.
const NativeTabs = createBottomTabNavigator();
const Tabs = withLayoutContext<BottomTabNavigationOptions, typeof NativeTabs.Navigator,
  TabNavigationState<ParamListBase>, BottomTabNavigationEventMap>(NativeTabs.Navigator);
const tabTargets = ['home-tab', 'practice-tab', 'speak-tab', 'progress-tab', 'therapy-tab'] as const;

export default function AppLayout() {
  return <AuthGuard><PracticeTourProvider><ExperienceBoundary><AppTabs /></ExperienceBoundary></PracticeTourProvider></AuthGuard>;
}
function AppTabs() {
  const profile=useContext(LearningProfileContext),insets=useSafeAreaInsets();
  const {width}=useWindowDimensions();
  const tablet=width>=768;
  const primary=primaryNavigation(profile?.audience==='child');
  const visible=new Set<string>(primary.map(screen=>screen.name));
  return <TourHost child={profile?.audience==='child'} ready={!!profile?.intake}><OfflineBanner />
    <Tabs initialRouteName="home" UNSTABLE_router={restoreTabState} screenOptions={{headerShown:false,tabBarActiveTintColor:'#0284C7',tabBarInactiveTintColor:'#475569',
      tabBarStyle:{height:(tablet?72:64)+insets.bottom,paddingBottom:insets.bottom+6,paddingTop:8,backgroundColor:'#fff',borderTopColor:'#E2E8F0'},
      tabBarItemStyle:tablet?{maxWidth:180}:undefined,
      tabBarLabelStyle:{fontSize:tablet?14:12,fontWeight:'600'}}}>
      {primary.map((screen,index)=><Tabs.Screen key={screen.name} name={screen.name} options={{title:screen.title,
        tabBarIcon:({color})=><TourAnchor id={tabTargets[index]}><MaterialCommunityIcons name={screen.icon} size={26} color={color}/></TourAnchor>}}/>)}
      {APP_ROUTES.filter(name=>!visible.has(name)).map(name=><Tabs.Screen key={name} name={name}
        options={{tabBarButton:()=>null,tabBarItemStyle:{display:'none'}}}/>)}
    </Tabs>
  </TourHost>;
}

