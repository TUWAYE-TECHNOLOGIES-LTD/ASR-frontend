import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
export const palette={ink:'#0F172A',muted:'#475569',accent:'#0284C7',paper:'#F8FAFC',line:'#E2E8F0',child:'#5856D6'};
export function Page({title,subtitle,children,child=false}:{title:string;subtitle?:string;children:React.ReactNode;child?:boolean}) {
  return <SafeAreaView style={ui.page} edges={['top','left','right']}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.content}>
    <Text style={[ui.eyebrow,child&&{color:palette.child}]}>{child?'TUWAYE • PLAY TOGETHER':'TUWAYE • YOUR EVERYDAY VOICE'}</Text>
    <Text accessibilityRole="header" style={ui.title}>{title}</Text>
    {!!subtitle&&<Text style={ui.body}>{subtitle}</Text>}{children}
  </ScrollView></SafeAreaView>;
}
export function Action({label,onPress,secondary=false,disabled=false}:{label:string;onPress:()=>void;secondary?:boolean;disabled?:boolean}) {
  return <TouchableOpacity accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={[ui.button,secondary&&ui.secondary,disabled&&{opacity:0.5}]}>
    <Text style={[ui.buttonText,secondary&&{color:palette.accent}]}>{label}</Text>
  </TouchableOpacity>;
}
export function Loading({error,retry}:{error?:string;retry:()=>void}) {
  return <Page title={error?'Please try again':'Getting ready'}>{error?<><Text accessibilityRole="alert" style={ui.body}>{error}</Text><Action label="Retry" onPress={retry}/></>:<ActivityIndicator accessibilityLabel="Loading preferences"/>}</Page>;
}
export function Panel({children}:{children:React.ReactNode}) {return <View style={ui.panel}>{children}</View>;}
export const ui=StyleSheet.create({page:{flex:1,backgroundColor:palette.paper},content:{padding:22,gap:18,width:'100%',maxWidth:700,alignSelf:'center',paddingBottom:40},
  eyebrow:{fontSize:12,fontWeight:'700',letterSpacing:1,color:palette.accent},title:{fontSize:30,fontWeight:'700',color:palette.ink},
  heading:{fontSize:21,fontWeight:'700',color:palette.ink},body:{fontSize:17,lineHeight:26,color:palette.muted},small:{fontSize:14,lineHeight:21,color:palette.muted},
  panel:{padding:20,gap:14,backgroundColor:'#fff',borderWidth:1,borderColor:palette.line,borderRadius:18},
  button:{minHeight:52,padding:16,justifyContent:'center',alignItems:'center',backgroundColor:palette.accent,borderRadius:12},
  secondary:{backgroundColor:'#fff',borderWidth:1,borderColor:palette.line},buttonText:{fontSize:17,fontWeight:'600',color:'#fff',textAlign:'center'},
  input:{borderWidth:1,borderColor:palette.line,borderRadius:10,padding:16,fontSize:18,color:palette.ink,backgroundColor:'#fff'},
  error:{fontSize:16,lineHeight:24,color:'#a51b26'},row:{flexDirection:'row',flexWrap:'wrap',gap:10},
});

