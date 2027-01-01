import { useCallback, useEffect, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { ActivityIndicator, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAuth } from '@/hooks/useAuth';
import { getSitGuruApiBaseUrl, sitguruApiFetch } from '@/lib/data/api';
import { supabase } from '@/lib/supabase';

type Registration = { pending: boolean; fullName?: string; zipCode?: string; email?: string; phone?: string; emailVerified?: boolean; phoneVerified?: boolean; hasPhoto?: boolean };
const endpoint = '/api/auth/complete-registration';
const earliest = Date.parse('2026-12-31T00:00:00-05:00');
function phoneNumber(phone: string) {
  const digits = phone.replace(/\D/g, '');
  const national = digits.length===11 && digits.startsWith('1') ? digits.slice(1) : digits;
  return /^[2-9]\d{9}$/.test(national) ? '+1'+national : '';
}
async function loadRegistration(): Promise<Registration> {
  const result = await sitguruApiFetch<Registration>(endpoint, { cache: 'no-store' });
  if (result.error || !result.data) throw new Error(result.error || 'Could not check registration.');
  return result.data;
}

export default function RegistrationGate() {
  const { user, signOut, reloadProfileAndRoles } = useAuth();
  const userId = user?.id;
  const candidate = Boolean(userId && (!user?.created_at || Date.parse(user.created_at)>=earliest));
  if (!candidate || !userId) return null;
  // Scope all verification and form state to the active account.
  return <RegistrationGateForUser key={userId} signOut={signOut} reloadProfileAndRoles={reloadProfileAndRoles} />;
}

function RegistrationGateForUser({ signOut, reloadProfileAndRoles }: Pick<ReturnType<typeof useAuth>, 'signOut' | 'reloadProfileAndRoles'>) {
  const [record,setRecord] = useState<Registration | null>(null);
  const [name,setName] = useState('');
  const [zip,setZip] = useState('');
  const [email,setEmail] = useState('');
  const [phone,setPhone] = useState('');
  const [code,setCode] = useState('');
  const [sent,setSent] = useState(false);
  const [terms,setTerms] = useState(false);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const applyRegistration = useCallback((data: Registration, initial: boolean) => {
    setRecord(data);
    if (initial) {
      setName(data.fullName || ''); setZip(data.zipCode || '');
      setEmail(data.email || ''); setPhone(data.phone || '');
    }
  }, []);
  async function refresh(initial = false) {
    const data = await loadRegistration();
    applyRegistration(data, initial);
  }
  useEffect(() => {
    let active = true;
    void loadRegistration().then(data => {
      if (active) applyRegistration(data, true);
    }).catch(e => {
      if (active) setMessage(e instanceof Error ? e.message : 'Could not check registration.');
    });
    return () => { active = false; };
  }, [applyRegistration]);
  async function run(action:()=>Promise<void>) {
    setBusy(true);setMessage('');
    try { await action(); } catch(e) {setMessage(e instanceof Error?e.message:'Please try again.');}
    finally {setBusy(false);}
  }
  if (record?.pending === false) return null;
  const disabled=busy || !record?.emailVerified || !record?.phoneVerified || name.trim().split(/\s+/).length<2 || !/^\d{5}$/.test(zip) || !terms;
  const button=(label:string,action:()=>Promise<void>,off=false)=><Pressable accessibilityRole="button" style={[styles.button,off&&{opacity:0.5}]} disabled={off} onPress={()=>void run(action)}><Text style={styles.buttonText}>{label}</Text></Pressable>;
  return <Modal visible animationType="slide" transparent={false} onRequestClose={()=>{}}>
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Finish joining SitGuru</Text>
      <Text style={styles.copy}>Your new account needs a verified email, mobile number and location. Contact details stay private.</Text>
      {message?<Text accessibilityRole="alert" style={styles.message}>{message}</Text>:null}
      {!record? <>{busy?<ActivityIndicator/>:null}{button('Check registration',()=>refresh(true),busy)}</> :
      <>
        <Text style={styles.label}>First and last name</Text><TextInput accessibilityLabel="First and last name" style={styles.input} value={name} onChangeText={setName} autoComplete="name"/>
        <Text style={styles.label}>ZIP code</Text><TextInput accessibilityLabel="ZIP code" style={styles.input} value={zip} onChangeText={v=>setZip(v.replace(/\D/g,'').slice(0,5))} keyboardType="number-pad"/>
        <Text style={styles.copy}>City and state are automatically validated from your ZIP code.</Text>
        <Text style={styles.label}>Email {record.emailVerified?'— verified':'— required'}</Text><TextInput accessibilityLabel="Email" style={styles.input} value={email} onChangeText={setEmail} editable={!record.emailVerified} keyboardType="email-address" autoCapitalize="none"/>
        {!record.emailVerified&&button('Send confirmation email',async()=>{
          if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error('Enter a valid email.');
          const {error}=await supabase.auth.updateUser({email:email.trim().toLowerCase()},{emailRedirectTo:getSitGuruApiBaseUrl()+'/auth/callback?next=%2Fregistration%2Fcomplete'});
          if(error) throw error;setMessage('Confirm the email, then return to SitGuru and refresh verification.');
        },busy)}
        <Text style={styles.label}>Mobile number {record.phoneVerified?'— verified':'— required'}</Text><TextInput accessibilityLabel="Mobile number" style={styles.input} value={phone} onChangeText={v=>{setPhone(v);setSent(false);}} editable={!record.phoneVerified} keyboardType="phone-pad"/>
        {!record.phoneVerified&&button('Send verification code',async()=>{
          const normalized=phoneNumber(phone);if(!normalized)throw new Error('Enter a valid US mobile number.');
          const {error}=await supabase.auth.updateUser({phone:normalized});if(error)throw error;setSent(true);
        },busy)}
        {sent&&!record.phoneVerified?<><TextInput accessibilityLabel="SMS verification code" style={styles.input} value={code} onChangeText={setCode} keyboardType="number-pad"/>{button('Verify mobile number',async()=>{const {error}=await supabase.auth.verifyOtp({phone:phoneNumber(phone),token:code.trim(),type:'phone_change'});if(error)throw error;await refresh();},busy||code.trim().length!==6)}</>:null}
        {button('Refresh verification status',()=>refresh(),busy)}
        <View style={styles.photo}><Text style={styles.initials}>{name.trim().split(/\s+/).map(n=>n[0]).slice(0,2).join('').toUpperCase()||'SG'}</Text><Text style={[styles.copy,{flex:1}]}>Choose a profile photo or a photo of your pet. Your initials appear until you choose one.</Text></View>
        {button(record.hasPhoto?'Replace profile photo':'Choose a profile or pet photo',async()=>{
          const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:0.6});
          if(result.canceled||!result.assets[0])return;
          const image=result.assets[0];
          const body=new FormData();
          if(Platform.OS==='web' && image.file) body.append('photo',image.file);
          else body.append('photo',{uri:image.uri,name:image.fileName||'profile.jpg',type:image.mimeType||'image/jpeg'} as unknown as Blob);
          const uploaded=await sitguruApiFetch<Registration>(endpoint,{method:'POST',body,timeoutMs:30000});
          if(uploaded.error)throw new Error(uploaded.error);await refresh();setMessage('Profile photo saved.');
        },busy)}
        <Text style={styles.copy}>Use a photo you have permission to share publicly.</Text>
        <Pressable accessibilityRole="checkbox" accessibilityState={{checked:terms}} onPress={()=>setTerms(!terms)} style={styles.photo}><Text style={styles.label}>{terms?'✓':'○'}</Text><Text style={styles.copy}>I agree to the SitGuru Terms and Privacy Policy.</Text></Pressable>
        <Pressable onPress={()=>void Linking.openURL(getSitGuruApiBaseUrl()+'/terms')}><Text style={styles.link}>Read terms</Text></Pressable>
        <Pressable onPress={()=>void Linking.openURL(getSitGuruApiBaseUrl()+'/privacy')}><Text style={styles.link}>Read privacy policy</Text></Pressable>
        {button('Complete registration',async()=>{
          const result=await sitguruApiFetch<Registration>(endpoint,{method:'POST',body:{fullName:name,zipCode:zip,acceptedTerms:terms},timeoutMs:20000});
          if(result.error||result.data?.pending!==false)throw new Error(result.error||'Could not complete registration.');
          setRecord(result.data);await reloadProfileAndRoles();
        },disabled)}
      </>}
      <Pressable onPress={()=>void signOut()}><Text style={styles.link}>Sign out</Text></Pressable>
    </ScrollView>
  </Modal>;
}
const styles=StyleSheet.create({
  container:{padding:24,paddingTop:64,gap:12,backgroundColor:'#FFFCF7',flexGrow:1},
  title:{fontSize:28,fontWeight:'800',color:'#102a23'},copy:{fontSize:15,lineHeight:22,color:'#475569'},
  label:{fontWeight:'700',fontSize:15,color:'#102a23'},
  input:{backgroundColor:'#fff',borderColor:'#cbd5e1',borderWidth:1,borderRadius:12,padding:14,minHeight:48,color:'#102a23'},
  button:{backgroundColor:'#08785e',borderRadius:12,padding:14},buttonText:{textAlign:'center',color:'#fff',fontWeight:'700'},
  message:{backgroundColor:'#e2e8f0',padding:12,borderRadius:10,color:'#102a23'},
  link:{fontWeight:'700',color:'#08785e',textDecorationLine:'underline',paddingVertical:6},
  photo:{flexDirection:'row',alignItems:'center',gap:12,padding:12,backgroundColor:'#ecfdf5',borderRadius:12},
  initials:{backgroundColor:'#d1fae5',color:'#065f46',fontSize:19,fontWeight:'800',borderRadius:24,width:48,height:48,textAlign:'center',lineHeight:48},
});
