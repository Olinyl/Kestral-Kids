import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as safety from '../lib/live-safety.js';

const checkedIn = {id:'attendance-a', data:{childRecordId:'demo-child-a',groupRecordId:'demo-group',bib:'A01',status:'checked_in'}};
const child = {id:'demo-child-a', data:{displayName:'Demo A',birthDate:'2015-01-01',medical:'Demo care note',medications:'Demo medication location',allergies:'Demo allergy',guardianName:'Demo guardian',guardianEmail:'example@example.test',guardianPhone:'000',pickupAdults:'[]',privateField:'never return'}};

test('assigned instructor receives only fields needed for the roster and care',()=>{
  const profile=safety.instructorChildView(child,checkedIn);
  assert.deepEqual(profile,{id:'demo-child-a',displayName:'Demo A',medical:'Medical conditions: Demo care note\nMedications and location: Demo medication location\nAllergies: Demo allergy'});
});
test('inactive children do not disclose health notes',()=>{
  assert.deepEqual(safety.instructorChildView(child,{...checkedIn,data:{...checkedIn.data,status:'expected'}}),{id:'demo-child-a',displayName:'Demo A',medical:''});
});
test('instructor incident view never includes caregiver contacts or pickup authorization',()=>{
  const data={id:'demo-report',data:{childRecordId:'demo-child-a',groupRecordId:'demo-group',childName:'Demo A',reporterName:'Demo staff',lastSeenPlace:'Demo base',foundAt:null,emergencyContacts:'private',authorizedPickupAdults:'private',medical:'private'} ,status:'active'};
  const safe=safety.instructorReportView(data);
  assert.equal(safe.id,'demo-report');assert.equal(safe.childRecordId,'demo-child-a');assert.equal(safe.status,'active');
  for (const key of ['emergencyContacts','authorizedPickupAdults','medical']) assert.equal(Object.hasOwn(safe,key),false);
});
test('released or expected attendance is not eligible for an instructor report',()=>{
  for (const data of [{...checkedIn.data,status:'released'},{...checkedIn.data,status:'expected'},{...checkedIn.data,release:{at:'2026-12-25T10:00:00Z'}},{...checkedIn.data,status:'checked_in',release:'recorded'}])
    assert.equal(safety.canReportAttendance({data}),false);
  assert.equal(safety.canReportAttendance(checkedIn),true);
});
test('incident form only accepts specified reporter observations',()=>{
  const result=safety.parseIncidentObservation({childRecordId:'demo-child-a',lastSeenTime:'13:20',lastSeenPlace:' Demo base ',clothing:'Demo coat',equipment:'',injuries:'',foundAt:'now',reporterUserId:'forged',medical:'not supplied by authority'});
  assert.deepEqual(result,{childRecordId:'demo-child-a',lastSeenTime:'1:20 PM',lastSeenPlace:'Demo base',clothing:'Demo coat',equipment:'',injuries:''});
});
test('malformed incident form fails closed',()=>{
  for(const body of [null,{}, {childRecordId:'x',lastSeenPlace:' ',lastSeenTime:'13:20'}, {childRecordId:'x',lastSeenPlace:'base',lastSeenTime:'26:15'},{childRecordId:'x',lastSeenPlace:'base',lastSeenTime:'13:20',clothing:{arbitrary:'object'}},{childRecordId:'x',lastSeenPlace:'x'.repeat(501),lastSeenTime:'13:20'}])
    assert.throws(()=>safety.parseIncidentObservation(body),{name:'InvalidObservationError'});
});
test('live release is never marked enabled by the policy',()=>{
  assert.deepEqual(safety.liveReleaseAvailability(),{enabled:false,reason:'Live release requires an atomic attendance and incident transition. Use your established manual pickup procedure.'});
});

test('actual live pickup route denies signed-out clients and does not cache responses',async()=>{
  if(process.env.PIEZAS_API_KEY) throw new Error('Never run this test with an actual Piezas key');
  const {liveHandler}=await import('../lib/live-workflow.js');
  const response=await liveHandler(new Request('http://localhost/api/live/pickup/release',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({childRecordId:'not-real'})}));
  assert.equal(response.status,401);
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.deepEqual(await response.json(),{error:'Sign in required.'});
});
