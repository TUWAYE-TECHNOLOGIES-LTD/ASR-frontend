import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

type Icon = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Dashboard styling for guided features without changing their data or controls. */
export function DashboardPage({title,icon,eyebrow,headline,description,children,badges=[],headerAction}:{
  title:string;icon:Icon;eyebrow?:string;headline?:string;description?:string;
  children:React.ReactNode;badges?:string[];headerAction?:React.ReactNode;
}) {
  return <SafeAreaView style={styles.page} edges={['top','left','right']}>
    <View style={styles.header}><View style={styles.icon}><MaterialCommunityIcons name={icon} size={25} color="#0284C7"/></View>
      <View style={styles.flex}><Text style={styles.brand}>TUWAYE AI</Text><Text accessibilityRole="header" style={styles.title}>{title}</Text></View>
      {headerAction}
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {!!headline&&<View style={styles.hero}><View style={styles.heroRow}><Text style={styles.eyebrow}>{eyebrow}</Text><MaterialCommunityIcons name={icon} size={20} color="#7DD3FC"/></View>
        <Text style={styles.headline}>{headline}</Text><Text style={styles.description}>{description}</Text>
        {!!badges.length&&<View style={styles.badges}>{badges.map(badge=><Text key={badge} style={styles.badge}>{badge}</Text>)}</View>}
      </View>}{children}
    </ScrollView>
  </SafeAreaView>;
}
export function DashboardPanel({children}:{children:React.ReactNode}) {
  return <View style={styles.card}>{children}</View>;
}
export function SectionHeading({icon,title}:{icon:Icon;title:string}) {
  return <View style={styles.section}><View style={styles.sectionIcon}><MaterialCommunityIcons name={icon} size={21} color="#0284C7"/></View><Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text></View>;
}
const styles=StyleSheet.create({
  page:{flex:1,backgroundColor:'#F8FAFC'},flex:{flex:1,gap:3},header:{backgroundColor:'#fff',paddingHorizontal:20,paddingVertical:16,flexDirection:'row',alignItems:'center',gap:12,borderBottomWidth:1,borderBottomColor:'#F1F5F9'},
  icon:{height:46,width:46,borderRadius:16,backgroundColor:'#F0F9FF',borderWidth:1,borderColor:'#BAE6FD',alignItems:'center',justifyContent:'center'},brand:{fontSize:10,fontWeight:'800',letterSpacing:1.2,color:'#64748B'},title:{fontSize:23,fontWeight:'800',color:'#0F172A'},
  content:{padding:20,gap:16,width:'100%',maxWidth:760,alignSelf:'center',paddingBottom:36},hero:{backgroundColor:'#0F172A',borderRadius:20,padding:20,gap:8},heroRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},eyebrow:{flex:1,fontSize:10,fontWeight:'800',letterSpacing:1,color:'#7DD3FC'},headline:{fontSize:19,lineHeight:25,fontWeight:'800',color:'#fff'},description:{fontSize:12,lineHeight:18,color:'#CBD5E1'},
  badges:{flexDirection:'row',flexWrap:'wrap',gap:6,paddingTop:2},badge:{backgroundColor:'#1E293B',borderWidth:1,borderColor:'#334155',borderRadius:8,paddingHorizontal:8,paddingVertical:4,color:'#BAE6FD',fontSize:11,fontWeight:'600'},
  card:{backgroundColor:'#fff',padding:18,borderRadius:20,borderWidth:1,borderColor:'#E2E8F0',gap:14},section:{flexDirection:'row',alignItems:'center',gap:10},sectionIcon:{width:36,height:36,borderRadius:12,backgroundColor:'#F0F9FF',alignItems:'center',justifyContent:'center'},sectionTitle:{flex:1,fontSize:18,lineHeight:25,fontWeight:'800',color:'#0F172A'},
});

