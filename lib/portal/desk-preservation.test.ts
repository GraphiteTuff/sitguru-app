import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {MANAGER_PORTAL_BRAND,MANAGER_PORTAL_SIDEBAR} from '../admin/growth/manager-portal';
import {INTERN_PORTAL_BRAND,INTERN_PORTAL_SIDEBAR,INTERN_PORTAL_MOBILE_MORE} from '../internship/intern-portal-nav';
import {canReadPrivateInternRecord,internshipActorKind} from '../internship/manager-access';

test('Desk identities and established Manager navigation groups are retained',()=>{
  assert.equal(MANAGER_PORTAL_BRAND.deskTitle,"Manager's Desk");
  assert.equal(MANAGER_PORTAL_BRAND.homePath,'/manager');
  // Preserve the existing displayed Intern brand; do not rename the dashboard.
  assert.equal(INTERN_PORTAL_BRAND.title,'Intern Portal');
  assert.deepEqual([...new Set(MANAGER_PORTAL_SIDEBAR.map(item=>item.group))],['My Manager Portal','My Growth Work','Team Management']);
  assert.deepEqual(MANAGER_PORTAL_SIDEBAR.filter(item=>item.group==='Team Management').map(item=>item.label),['My Team','Intern Team','Intern Hours & Approvals','Assignments','Check-Ins','Milestones']);
});
test('new capabilities stay adjacent to approved peers without replacing Intern destinations',()=>{
  assert.equal(MANAGER_PORTAL_SIDEBAR.filter(item=>item.href==='/manager/intern-hours').length,1);
  const manager=MANAGER_PORTAL_SIDEBAR.map(item=>item.label);
  assert.deepEqual(manager.slice(manager.indexOf('Content Studio'), manager.indexOf('Content Studio') + 3), [
    'Content Studio', 'Reads & Media', 'Community Studio',
  ]);
  assert.equal(manager[manager.indexOf('Campus Growth')+1],'Market Density');
  assert.deepEqual(INTERN_PORTAL_SIDEBAR.map(item=>item.id),[
    'home','portal','work','social-studio','content','reads','community','assignments','milestones',
    'hours','checkins','messages','results','pack-crm','pack-followups','calendar','metrics','socialIntelligence',
    'growth','toolkit','campus','referrals','training','resources','help',
  ]);
  assert.ok(INTERN_PORTAL_MOBILE_MORE.some(item=>item.href==='/intern/community-studio'));
  assert.ok(INTERN_PORTAL_MOBILE_MORE.some(item=>item.href==='/social-studio'));
  assert.deepEqual(manager.slice(manager.indexOf('Pack Relationship Center'),manager.indexOf('Pack Relationship Center')+3),['Pack Relationship Center','Pack Follow-Ups','Calendar']);
  for(const route of ['/intern/pack-crm','/intern/pack-followups']){
    assert.equal(INTERN_PORTAL_SIDEBAR.filter(item=>item.href===route).length,1);
    assert.equal(INTERN_PORTAL_MOBILE_MORE.filter(item=>item.href===route).length,1);
  }
});
test('shared Desk enhancements do not grant Admin or another interns access',()=>{
  assert.equal(internshipActorKind({role:'social_community_manager'}),'manager');
  assert.equal(internshipActorKind({isIntern:true}),'intern');
  assert.equal(canReadPrivateInternRecord({actor:'manager',actorUserId:'manager-a',managerUserId:'manager-b',targetInternId:'intern-a'}),false);
  assert.equal(canReadPrivateInternRecord({actor:'intern',actorInternId:'intern-a',targetInternId:'intern-b'}),false);
  assert.equal(canReadPrivateInternRecord({actor:'intern',actorInternId:'intern-a',targetInternId:'intern-a'}),true);
});

test('referral command center uses readable light hero and non-overlapping mobile tools',()=>{
  const read=(path:string)=>readFileSync(path,'utf8');
  const frame=read('components/admin/growth/GrowthPageFrame.tsx');
  const page=read('app/admin/referrals/page.tsx');
  const admin=read('app/admin/layout.tsx');
  const manager=read('components/manager/ManagerPortalShell.tsx');
  const rogue=read('components/admin/RogueFloatingAssistant.tsx');
  const dock=read('components/messaging/DeskChatDock.tsx');
  assert.match(page,/<GrowthPageFrame\s+variant="desk"/);
  assert.doesNotMatch(frame,/desk \? "[^"]+" : "!text-white/);
  assert.match(admin,/hideMobileLauncher=\{isReferralWorkspace\}/);
  assert.match(admin,/<RogueFloatingAssistant inlineOnMobile \/>/);
  assert.match(manager,/hideMobileLauncher=\{pathname === "\/manager\/referrals"/);
  assert.match(rogue,/inlineOnMobile && !open \? "hidden lg:flex"/);
  assert.match(dock,/hideMobileLauncher && !open/);
  assert.match(dock,/\{alert \? \(/);
});

test('Community Studio is the primary destination for outreach rather than repeated menu buttons', () => {
  const read = (path: string) => readFileSync(path, 'utf8');
  const admin = read('app/admin/layout.tsx');
  assert.doesNotMatch(admin, /Social Media Manager/);
  assert.match(admin, /seenMoreHrefs/);
  assert.doesNotMatch(read('app/admin/growth/page.tsx'), /Guru Match|Event Match/);
  assert.match(read('app/admin/growth/community-studio/page.tsx'), /requireGrowthWorkplace\("admin"\)/);
  for (const [role, route] of [['manager', '/manager/community-studio'], ['intern', '/intern/community-studio']] as const) {
    const studio = read(`app/${role}/community-studio/page.tsx`);
    assert.equal(studio.split(`href="${route}/guru-match"`).length - 1, 1);
    assert.equal(studio.split(`href="${route}/event-match"`).length - 1, 1);
    assert.doesNotMatch(read(`app/${role}/metrics/page.tsx`), /community-studio\/(guru-match|event-match)/);
  }
  assert.doesNotMatch(read('components/community-studio/CommunityWorkLinks.tsx'), /Guru Match/);
  assert.equal(MANAGER_PORTAL_SIDEBAR.filter(item => item.href === '/manager/community-studio').length, 1);
  assert.equal(INTERN_PORTAL_SIDEBAR.filter(item => item.href === '/intern/community-studio').length, 1);
});
