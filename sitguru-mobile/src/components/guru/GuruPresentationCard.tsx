import {useState} from 'react';
import {Image,Modal,ScrollView,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import SitGuruButton from '@/components/SitGuruButton';
import {getSitGuruApiBaseUrl} from '@/lib/data/api';

export default function GuruPresentationCard({slug,name,initiallyExpanded=false,preview=false}:{
  slug:string;name:string;initiallyExpanded?:boolean;preview?:boolean;
}){
  const {width,height}=useWindowDimensions();
  const [expanded,setExpanded]=useState(initiallyExpanded);
  const [posterError,setPosterError]=useState(false);
  const [qrError,setQrError]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const safe=/^[A-Za-z0-9_-]{2,120}$/.test(slug);
  if(!safe)return null;
  const base=getSitGuruApiBaseUrl();
  const encoded=encodeURIComponent(slug);
  const posterUrl=base+'/api/social-card/guru/'+encoded+'/portrait';
  const qrUrl=base+'/api/guru/profile-qr?slug='+encoded+'&retry='+attempt;
  const first=name.trim().split(/\s+/)[0]||'Your Guru';
  const cta='Scan to Meet '+first+' Today!';
  const inlineSize=Math.max(100,Math.min(width-80,360));
  const fullSize=Math.max(100,Math.min(width-48,height-240,640));
  function retry(){setQrError(false);setAttempt(n=>n+1);}
  function code(size:number){
    return qrError?(
      <View style={{width:size,maxWidth:'100%',gap:10}}>
        <Text style={styles.copy}>This QR code is temporarily unavailable.</Text>
        <SitGuruButton label="Retry QR code" onPress={retry} variant="secondary"/>
      </View>
    ):(
      <Image source={{uri:qrUrl}} style={{width:size,height:size,maxWidth:'100%',backgroundColor:'#FFFFFF'}} resizeMode="contain" accessibilityLabel={cta+' — scannable profile QR code'} onError={()=>setQrError(true)}/>
    );
  }
  return (
    <View style={styles.card}>
      {!posterError?<Image source={{uri:posterUrl}} style={styles.poster} resizeMode="contain" accessibilityLabel={name+' SitGuru promotional card'} onError={()=>setPosterError(true)}/>:null}
      <View style={styles.qrPanel}>
        <Text style={styles.eyebrow}>{preview?'PROFILE PREVIEW':'MEET YOUR LOCAL GURU'}</Text>
        <Text style={styles.title}>{cta}</Text>
        <Text style={styles.copy}>{preview?'Scan to explore this preview profile.':'Scan to see services and booking options. Your visit supports this Guru’s referral activity.'}</Text>
        {code(inlineSize)}
        <SitGuruButton label="Show full-screen QR code" onPress={()=>setExpanded(true)} variant="secondary"/>
      </View>
      <Modal visible={expanded} animationType="fade" presentationStyle="fullScreen" onRequestClose={()=>setExpanded(false)}>
        <SafeAreaView style={styles.fullScreen}>
          <ScrollView contentContainerStyle={styles.fullContent} keyboardShouldPersistTaps="handled">
            <View style={styles.fullPanel}>
              <Text style={styles.eyebrow}>SITGURU · {preview?'PROFILE PREVIEW':'LOCAL PET CARE'}</Text>
              <Text style={styles.title}>{cta}</Text>
              <Text style={styles.copy}>Ask the Pet Parent to open their camera and scan this code.</Text>
              {code(fullSize)}
              <SitGuruButton label="Close QR code" onPress={()=>setExpanded(false)}/>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
const styles=StyleSheet.create({
  card:{backgroundColor:'#F3F8EA',borderRadius:22,borderWidth:1,borderColor:'#D1EADD',padding:12,gap:12,alignItems:'center'},
  poster:{width:'100%',maxWidth:560,aspectRatio:4/5,borderRadius:14},
  qrPanel:{backgroundColor:'#FFFFFF',borderRadius:18,padding:14,width:'100%',maxWidth:560,alignItems:'center',gap:8},
  eyebrow:{fontSize:12,fontWeight:'800',letterSpacing:1,color:'#0D5C3A',textAlign:'center'},
  title:{fontSize:22,fontWeight:'800',color:'#103F30',textAlign:'center'},
  copy:{fontSize:15,lineHeight:22,color:'#36534A',textAlign:'center'},
  fullScreen:{flex:1,backgroundColor:'#FFFFFF'},
  fullContent:{flexGrow:1,justifyContent:'center',alignItems:'center',padding:16},
  fullPanel:{width:'100%',maxWidth:690,alignItems:'center',gap:12,backgroundColor:'#FFFFFF'},
});
