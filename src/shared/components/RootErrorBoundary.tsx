import React from 'react';
import type { ErrorBoundaryProps } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';

/** Do not display exception text: server errors can contain private request data. */
export function RootErrorBoundary({ retry }: ErrorBoundaryProps) {
  return <View style={{flex:1,justifyContent:'center',padding:24,gap:20,backgroundColor:'#fff'}}>
    <Text accessibilityRole="header" style={{fontSize:24,fontWeight:'700',color:'#17352e'}}>Something went wrong</Text>
    <Text style={{fontSize:17,color:'#475569'}}>Please try opening this screen again. If the issue continues, restart the app and contact support.</Text>
    <TouchableOpacity accessibilityRole="button" onPress={()=>{void retry();}} style={{padding:16,backgroundColor:'#146c50',borderRadius:12}}>
      <Text style={{color:'#fff',textAlign:'center',fontSize:17}}>Try again</Text>
    </TouchableOpacity>
  </View>;
}
