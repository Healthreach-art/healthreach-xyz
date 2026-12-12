import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { patientGreetingName } from '../lib/patient-greeting.mjs';

assert.equal(patientGreetingName('Hlawulekani Malungane'), 'Hlawulekani');
assert.equal(patientGreetingName('  Amahle  Ndlovu '), 'Amahle');
assert.equal(patientGreetingName(''), 'there');
assert.equal(patientGreetingName(null), 'there');
assert.equal(patientGreetingName(undefined), 'there');

const dashboardRoute = await readFile(new URL('../app/dashboard/[...path]/error.tsx', import.meta.url), 'utf8');
const dashboardApp = await readFile(new URL('../app/page.jsx', import.meta.url), 'utf8');
const firebaseWorkspace = await readFile(new URL('../lib/firebase-workspace.mjs', import.meta.url), 'utf8');
const demoWorkspace = await readFile(new URL('../app/api/workspace/route.js', import.meta.url), 'utf8');
assert.match(dashboardRoute, /We couldn’t open your dashboard/);
assert.match(dashboardRoute, /Try again/);
assert.match(dashboardApp, /const profile=s\?\.profile\|\|/);
assert.match(firebaseWorkspace, /s\.profiles\?\.\[identity\.uid\]\|\|\{\}/);
assert.match(demoWorkspace, /s\.profiles\?\.\[session\.accountId\]\|\|/);
console.log('Patient dashboard resilience checks passed: missing profile names and profile records fall back safely, and dashboard render failures show recovery actions.');

// Poller regression: a slow refresh must not overlap another or survive cleanup.
const {workspacePollInterval,createWorkspacePoller}=await import('../lib/workspace-polling.mjs');
assert.equal(workspacePollInterval('Driver',{driverOnline:true}),4000);
assert.equal(workspacePollInterval('Driver'),15000);
assert.equal(workspacePollInterval('Patient',{patientTracking:true}),8000);
assert.equal(workspacePollInterval('Patient'),30000);
assert.equal(workspacePollInterval('Admin'),15000);
let scheduled=null,delay=null,resolveRefresh,refreshes=0,visible=true;
const poller=createWorkspacePoller({interval:30000,isVisible:()=>visible,refresh:()=>{refreshes++;return new Promise(resolve=>{resolveRefresh=resolve;});},setTimer:(fn,ms)=>{assert.equal(scheduled,null);scheduled=fn;delay=ms;return 1;},clearTimer:()=>{scheduled=null;}});
function fire(){const fn=scheduled;scheduled=null;fn();}
poller.start();assert.equal(delay,0);fire();assert.equal(refreshes,1);poller.resume();assert.equal(scheduled,null);resolveRefresh(false);await Promise.resolve();assert.equal(delay,60000);
visible=false;fire();assert.equal(refreshes,1);assert.equal(delay,30000);
visible=true;poller.resume();assert.equal(delay,0);fire();assert.equal(refreshes,2);poller.stop();resolveRefresh(true);await Promise.resolve();assert.equal(scheduled,null);
assert.match(dashboardApp,/createWorkspacePoller/);
assert.match(demoWorkspace,/out = structuredClone\(out\);/);
console.log('Adaptive polling, non-overlap, visibility, failure backoff and cleanup checks passed.');
