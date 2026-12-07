import {router} from 'expo-router';
import {useEffect,useState} from 'react';
import {ScrollView,Text,View,StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import RoleGate from '@/components/RoleGate';
import SitGuruButton from '@/components/SitGuruButton';
import GuruPresentationCard from '@/components/guru/GuruPresentationCard';
import {sitguruApiFetch} from '@/lib/data/api';
import {useAuth} from '@/hooks/useAuth';
type Stats={available:boolean;slug?:string;name?:string;scans?:number;signups?:number;firstBookings?:number;trackingEnabled?:boolean;reason?:string;error?:string};
function MyQr(){
 const {user}=useAuth();
 const [snapshot,setSnapshot]=useState<{key:string;data:Stats|null;error:string}|null>(null);
 const [attempt,setAttempt]=useState(0);
 const requestKey=(user?.id||'')+':'+attempt;
 const data=user?.id&&snapshot?.key===requestKey?snapshot.data:null;
 const error=user?.id&&snapshot?.key===requestKey?snapshot.error:'';
 useEffect(()=>{
  let live=true;
  if(!user?.id)return;
  void sitguruApiFetch<Stats>('/api/referrals/guru-qr/me',{cache:'no-store',timeoutMs:20000}).then(r=>{if(!live)return;setSnapshot({key:requestKey,data:r.data,error:r.error||''});});
  return()=>{live=false;};
 },[user?.id,requestKey]);
 return <SafeAreaView style={styles.screen}><ScrollView contentContainerStyle={styles.content}>
  <SitGuruButton label="Back" variant="secondary" onPress={()=>router.back()}/>
  <Text style={styles.title}>My QR Code</Text>
  <Text style={styles.copy}>Show your card to Pet Parents. Their scan opens your profile and tracks referral activity.</Text>
  {data?.available&&data.slug&&data.name?<GuruPresentationCard key={data.slug} slug={data.slug} name={data.name}/>:<Text style={styles.copy}>{error||data?.reason||'Loading your public profile and QR activity…'}</Text>}
  {data?.available?<View style={styles.stats}>{[['Scans',data.scans],['Signups',data.signups],['First bookings',data.firstBookings]].map(([label,value])=><View key={String(label)} style={styles.stat}><Text style={styles.number}>{value??'—'}</Text><Text style={styles.copy}>{label}</Text></View>)}</View>:null}
  {data?.available&&data.error?<Text style={styles.copy}>{data.error}</Text>:null}
  {data?.trackingEnabled===false?<Text style={styles.copy}>Referral tracking for this code is disabled.</Text>:null}
  <SitGuruButton label="Refresh activity" variant="secondary" onPress={()=>setAttempt(n=>n+1)}/>
  <Text style={styles.copy}>A scan is not an earned reward. Existing referral eligibility rules apply.</Text>
 </ScrollView></SafeAreaView>;
}
export default function GuruMyQrScreen(){return <RoleGate requiredRole="guru"><MyQr/></RoleGate>;}
const styles=StyleSheet.create({
 screen:{flex:1,backgroundColor:'#F3F8EA'},content:{padding:16,gap:14,width:'100%',maxWidth:760,alignSelf:'center'},
 title:{fontSize:30,fontWeight:'800',color:'#103F30'},copy:{fontSize:14,lineHeight:21,color:'#36534A'},
 stats:{flexDirection:'row',gap:8},stat:{flex:1,padding:12,borderRadius:14,backgroundColor:'#FFFFFF',gap:4},
 number:{fontSize:24,fontWeight:'800',color:'#0D5C3A'},
});
