import assert from 'node:assert/strict';
import {campaignAction, requireCampaignAccess, playerId} from './campaign_store.js';
import {createCampaignRuntime} from './campaign_runtime.js';
import {fixture, user} from './test_campaign.mjs';

const f = fixture();
for (const level of [undefined, null, 0, 7, -1, 'abc', 7.8, Infinity]) {
  const account = {...user('locked'), prefs:{level}};
  await assert.rejects(campaignAction(f.db, account, {action:'campaign_join', side:'trinh', level:99}), /cấp tài khoản 8/);
}
assert.equal(f.writes, 0, 'Locked players must not mutate campaign state');
const account = user('eligible');
const joined = await campaignAction(f.db, account, {action:'campaign_join', side:'trinh'});
assert.equal(joined.player.side, 'trinh');
account.prefs.level = 7;
await assert.rejects(campaignAction(f.db, account, {action:'campaign_begin', heroId:1}), /cấp tài khoản 8/);
const saved = f.rows.get('guilds/' + await playerId(account.$id));
saved.travel = {origin:'Hà Nội', target:'Bắc Ninh', arriveAt:Date.now() + 60000};
await campaignAction(f.db, account, {action:'campaign_view'});
for (const action of ['campaign_move','campaign_join','campaign_begin','campaign_heal','campaign_claim_starter','campaign_watch']) {
  assert.throws(() => requireCampaignAccess(account, saved, action), /cấp tài khoản 8/);
}
for (const action of ['campaign_view','campaign_act','campaign_retreat']) requireCampaignAccess(account, saved, action);
const runtime = createCampaignRuntime(f.db);
await assert.rejects(runtime.action({...user('low'),prefs:{level:7}}, {action:'campaign_view', activeBattle:true}), /cấp tài khoản 8/);
await assert.rejects(runtime.subscribe({...user('low'),prefs:{level:7}}, () => {}, 'Hà Nội'), /cấp tài khoản 8/);
await assert.rejects(runtime.action({...user('low'),prefs:{level:7}}, {action:'campaign_renown_view'}), /cấp tài khoản 8/);
console.log('PASS campaign Lv.8 boundary, forged input, no locked writes, active expedition recovery and runtime access');
