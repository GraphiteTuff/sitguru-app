import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/hooks/useAuth';
import { sitguruApiFetch } from '@/lib/data/api';

type Dashboard = {
  kind: 'creator' | 'partner';
  name: string;
  organization?: string;
  dashboardUrl: string;
  shareUrl: string | null;
  metricPeriod: string;
  metrics: { label: string; value: number | null }[];
  affiliate?: { status: string; registrations: number; approvedCents: number; paidCents: number; shareUrl: string | null } | null;
  campaignNote?: string | null;
};
type Payload = { dashboards: Dashboard[]; activationRequired: boolean };
const site = 'https://www.sitguru.com';

function Button({ label, action }: {label: string; action: () => void}) {
  return <Pressable accessibilityRole="button" style={styles.button} onPress={action}><Text style={styles.buttonText}>{label}</Text></Pressable>;
}

export default function PartnerCommandCenter() {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <SafeAreaView style={styles.screen}><ActivityIndicator /></SafeAreaView>;
  if (!isAuthenticated || !user) return <SafeAreaView style={styles.screen}><Button label="Sign in" action={() => router.push('/login')} /></SafeAreaView>;
  // Remount on an account switch so no previously loaded private metrics remain.
  return <CommandCenter key={user.id} />;
}

function CommandCenter() {
  const { width } = useWindowDimensions();
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let alive = true;
    void sitguruApiFetch<Payload>('/api/mobile/partner-command-center', {cache:'no-store',timeoutMs:20000}).then(result => {
      if (!alive) return;
      setData(result.data);
      setError(result.error || '');
      setBusy(false);
    }).catch(() => {if (alive) {setError('Unable to load your workspace.');setBusy(false);}});
    return () => {alive = false;};
  }, [version]);
  const refresh = () => {setBusy(true);setData(null);setError('');setVersion(v=>v+1);};
  const open = (url: string) => {void Linking.openURL(url).catch(()=>setError('Unable to open the link.'));};
  const share = (url: string) => {void Share.share({message:url}).catch(()=>setError('Unable to share the link.'));};
  return <SafeAreaView style={styles.screen}>
    <ScrollView contentContainerStyle={styles.content}>
      <Button label="Back to account" action={() => router.replace('/account')} />
      <Text accessibilityRole="header" style={styles.title}>Creator &amp; Partner Command Center</Text>
      {busy && <ActivityIndicator accessibilityLabel="Loading workspace" />}
      {!!error && <Text accessibilityRole="alert" style={styles.note}>{error}</Text>}
      {!busy && <Button label="Refresh performance" action={refresh} />}
      {data?.activationRequired && <View style={styles.card}><Text style={styles.heading}>Activate your invited creator workspace</Text><Button label="Continue on secure website" action={()=>open(site+'/reads/creators/studio')} /></View>}
      {data && !data.dashboards.length && !data.activationRequired && <View style={styles.card}><Text style={styles.heading}>No linked workspace yet</Text><Text style={styles.note}>Contact SitGuru to connect your approved creator or professional partner account.</Text></View>}
      {data?.dashboards.map(dashboard => <View key={dashboard.kind} style={styles.card}>
        <Text style={styles.note}>{dashboard.kind === 'creator' ? 'Creator partner' : 'Professional partner'}</Text>
        <Text accessibilityRole="header" style={styles.heading}>Welcome, {dashboard.name}</Text>
        {!!dashboard.organization && <Text style={styles.note}>{dashboard.organization}</Text>}
        <Text style={styles.note}>{dashboard.metricPeriod}</Text>
        <View style={styles.metrics}>
          {dashboard.metrics.map(metric=><View key={metric.label} style={[styles.metric,{width:width>=768?'31%':width>=360?'47%':'100%'}]}><Text style={styles.note}>{metric.label}</Text><Text style={styles.value}>{metric.value===null?'Unavailable':metric.value.toLocaleString('en-US')}</Text></View>)}
        </View>
        {dashboard.kind==='creator' && <View style={styles.affiliate}>
          <Text style={styles.heading}>Affiliate campaigns</Text>
          {dashboard.affiliate ? <>
            <Text style={styles.note}>{dashboard.affiliate.status}</Text>
            <Text style={styles.note}>Registrations: {dashboard.affiliate.registrations}</Text>
            <Text style={styles.note}>Approved unpaid: ${(dashboard.affiliate.approvedCents/100).toFixed(2)} · Paid: ${(dashboard.affiliate.paidCents/100).toFixed(2)}</Text>
            {dashboard.affiliate.shareUrl && <Button label="Share active affiliate link" action={()=>share(dashboard.affiliate!.shareUrl!)} />}
          </> : <Text style={styles.note}>{dashboard.campaignNote || 'No assigned affiliate campaign.'}</Text>}
        </View>}
        {dashboard.shareUrl && <Button label="Share my tracked link" action={()=>share(dashboard.shareUrl!)} />}
        <Button label="Open full workspace & marketing kit (web)" action={()=>open(dashboard.dashboardUrl)} />
      </View>)}
      <Button label="Contact SitGuru for growth support" action={()=>open('mailto:jason@sitguru.com')} />
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  screen:{flex:1,backgroundColor:'#f7fafc'},
  content:{width:'100%',maxWidth:1000,alignSelf:'center',padding:16,gap:14},
  title:{fontSize:26,fontWeight:'800',color:'#17334b'},
  heading:{fontSize:20,fontWeight:'800',color:'#17334b'},
  card:{backgroundColor:'#fff',borderColor:'#c7ddd5',borderWidth:1,borderRadius:20,padding:16,gap:12},
  metrics:{flexDirection:'row',flexWrap:'wrap',gap:8},
  metric:{minWidth:0,backgroundColor:'#e9f5ef',borderRadius:12,padding:10,gap:4},
  value:{fontSize:22,fontWeight:'800',color:'#095c43'},
  note:{fontSize:14,color:'#334155'},
  affiliate:{backgroundColor:'#eef0ff',padding:12,borderRadius:14,gap:8},
  button:{minHeight:48,backgroundColor:'#17684f',borderRadius:12,padding:12,justifyContent:'center',alignItems:'center'},
  buttonText:{color:'#fff',fontWeight:'700',fontSize:15,textAlign:'center'},
});
