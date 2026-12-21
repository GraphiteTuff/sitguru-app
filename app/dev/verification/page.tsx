import {notFound} from 'next/navigation';
import Link from 'next/link';
import PackFixture from '@/app/dev/pack/page';
import CommunityFixture from '@/app/dev/community-studio/page';
import ManagerPortalShell from '@/components/manager/ManagerPortalShell';
import ManagerDeskHome from '@/components/manager/ManagerDeskHome';
import InternPortalShell from '@/components/internship/InternPortalShell';
import InternDeskVerification from '@/components/dev/InternDeskVerification';
import IndividualInternDashboard from '@/components/internship/IndividualInternDashboard';
import InternAssignmentsVerification from '@/components/dev/InternAssignmentsVerification';
import InternAutosaveVerification from '@/components/dev/InternAutosaveVerification';
import InternSuccessCenter from '@/components/internship/InternSuccessCenter';
import InternSuccessFaqEditor from '@/components/manager/InternSuccessFaqEditor';
import InternReferralHome from '@/components/internship/InternReferralHome';
import {fixtureInternReferralSnapshot} from '@/lib/internship/intern-referrals';
import AdminLayout from '@/app/admin/layout';
import MarketGrowthBoard from '@/components/admin/MarketGrowthBoard';
import {documentationInternWorkspace} from '@/lib/internship/documentation-fixture';
import {summarizeInternshipHours} from '@/lib/internship/hours';
import {buildMarketDensityMarket,summarizeMarkets} from '@/lib/admin/market-density';
import {buildActivityHeatmap} from '@/lib/internship/activity-heatmap';

export const dynamic='force-dynamic';
const pages=['pack','community','manager','intern','intern-dashboard','assignments','intern-autosave','intern-help','manager-intern-help','intern-referrals','admin','market'] as const;
export default async function VerificationPage({searchParams}:{searchParams:Promise<{page?:string;width?:string;canvas?:string}>}) {
  if(process.env.NODE_ENV!=='development'||process.env.VERCEL||process.env.SITGURU_LOCAL_PREVIEW!=='true')notFound();
  const params=await searchParams;
  const page=pages.includes(params.page as typeof pages[number])?params.page!:'pack';
  const width=[320,390,768,1440].includes(Number(params.width))?Number(params.width):390;
  if(params.canvas!=='1')return <main className="min-h-screen bg-slate-100 p-4"><div className="mb-4 flex flex-wrap gap-3 text-sm font-bold">{pages.map(value=><Link key={value} href={`?page=${value}&width=${width}`}>{value}</Link>)}<span>·</span>{[320,390,768,1440].map(value=><Link key={value} href={`?page=${page}&width=${value}`}>{value}px</Link>)}</div><p className="mb-4 text-xs text-slate-600">Rendered application components with synthetic local data. Header authentication and role dropdowns require real isolated accounts; fixture names are not authenticated identities.</p><iframe title={`${page} at ${width}px`} src={`?page=${page}&canvas=1`} width={width} height={1050} className="block rounded-xl border border-slate-300 bg-white"/></main>;
  if(page==='pack')return <PackFixture searchParams={Promise.resolve({canvas:'1'})}/>;
  if(page==='community')return <CommunityFixture/>;
  if(page==='assignments')return <InternAssignmentsVerification/>;
  if(page==='intern-autosave')return <InternAutosaveVerification/>;
  if(page==='intern-help')return <InternPortalShell assigned onboarded localVerification><p className="mb-3 text-xs text-amber-900">Synthetic Intern Success Center · authenticated identity unverified</p><InternSuccessCenter previewStaffFaqs/></InternPortalShell>;
  if(page==='manager-intern-help')return <ManagerPortalShell><p className="mb-3 text-xs text-amber-900">Synthetic staff Success Center editor · authenticated identity unverified</p><InternSuccessFaqEditor records={[]} preview/></ManagerPortalShell>;
  if(page==='intern-referrals')return <InternPortalShell assigned onboarded localVerification><InternReferralHome snapshot={fixtureInternReferralSnapshot()} preview/></InternPortalShell>;
  if(page==='admin')return <AdminLayout><div className="p-4"><p className="text-sm text-amber-900">Local Admin header and navigation preview only. No authenticated account or dashboard data. Profile, authorized roles and module access require isolated authenticated verification.</p></div></AdminLayout>;
  if(page==='manager')return <ManagerPortalShell><p className="mb-3 text-xs text-amber-900">Synthetic Manager fixture · authenticated identity unverified</p><ManagerDeskHome desk={{firstName:'Fixture',fullName:'Fixture Manager',email:'fixture.manager@example.test',title:'Social Media & Community Growth Manager',cards:[],reviews:[],questions:[],initiatives:[],messages:[],extras:{myTime:null,needsAttention:[]},myTimeSnap:null,activityHeatmap:buildActivityHeatmap({})}}/></ManagerPortalShell>;
  if(page==='intern') {
    const data=documentationInternWorkspace();
    const hourSummary=summarizeInternshipHours({requiredHours:150,requirementStatus:'set',plannedWeeklyHours:20,internshipWeeks:16,startDate:data.intern.academicStartDate,entries:[],exceptions:[],weekZeroReady:true,internshipStatus:'active'});
    return <InternPortalShell assigned onboarded localVerification><p className="mb-3 text-xs text-amber-900">Synthetic Intern fixture · authenticated identity unverified</p><InternDeskVerification data={data} hourSummary={hourSummary}/></InternPortalShell>;
  }
  if(page==='intern-dashboard') {
    const data=documentationInternWorkspace();
    const hourSummary=summarizeInternshipHours({requiredHours:150,requirementStatus:'set',plannedWeeklyHours:20,internshipWeeks:16,startDate:data.intern.academicStartDate,entries:[],exceptions:[],weekZeroReady:true,internshipStatus:'active'});
    return <ManagerPortalShell><p className="mb-3 text-xs text-amber-900">Synthetic individual intern dashboard · authenticated identity unverified</p><IndividualInternDashboard intern={data.intern} card={{id:data.intern.id,name:data.intern.fullName,school:'Example University',weekLabel:'Week 3',phase:'Learning',milestone:'Campus outreach',requiredLabel:'150',expectedLabel:'40',submittedLabel:'12',approvedLabel:String(hourSummary.approvedHours),remainingLabel:String(hourSummary.remainingHours ?? 150),paceLabel:hourSummary.paceLabel,paceTone:hourSummary.paceTone,awaitingReview:1,questions:1,nextDeadline:'Jan 19',lastSubmission:'Jan 12',statuses:['On track'],summary:hourSummary,avatarUrl:data.intern.avatarUrl}} reviews={[{id:'review-1',internId:data.intern.id,internName:data.intern.fullName,targetType:'task',title:'Campus story draft',weekLabel:'Week 3',submittedAt:'2026-01-12',hours:'',reportSection:'',statusLabel:'Needs review',stage:'submitted_to_ava',evidence:'https://sitgurullc.sharepoint.com/sites/SitGuruMarketingCommunityGrowth/Shared%20Documents/Intern%20Projects/Taylor%20Morgan/Campus%20story%20draft/SitGuru%20Assignment%20Work.md',ceo:false}]} questions={[{id:'q-1',internId:data.intern.id,targetType:'task',targetId:'task-1',targetTitle:'Campus story',question:'Can I post this after Ava reviews the caption?',urgency:'normal',status:'open',answer:'',askedByRole:'intern',askedAt:'2026-01-12',answeredAt:null,internName:data.intern.fullName}]} canCeo={false} referralSnapshot={fixtureInternReferralSnapshot({internId:data.intern.id,internName:data.intern.fullName})} /></ManagerPortalShell>;
  }
  const markets=[buildMarketDensityMarket({key:'fixture-market',city:'Doylestown',state:'PA',zip:'18901',latitude:40.31,longitude:-75.13,guruCount:4,bookableCount:3,petParentCount:12,ambassadorCount:2,bookingCount:8})];
  return <ManagerPortalShell><p className="mb-3 text-xs text-amber-900">Synthetic market counts · map tiles are external public resources</p><MarketGrowthBoard markets={markets} summary={summarizeMarkets(markets)}/></ManagerPortalShell>;
}
