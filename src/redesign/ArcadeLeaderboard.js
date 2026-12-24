// Anonymous world records: just one fastest time and server timestamp per map.
// Firebase REST keeps the game tiny and does not require accounts or an SDK.
const BASE='https://matthewbachraty-75213-default-rtdb.firebaseio.com/arcadeRecordsV1';
const MAPS=['overlook','desert','space'];
const valid=record=>record&&Number.isInteger(record.timeMs)&&record.timeMs>=17000&&record.timeMs<=300000&&Number.isFinite(record.achievedAt)&&record.achievedAt>0;
async function request(path='',options={}){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),4500);
  try{
    const response=await fetch(BASE+path+'.json',{cache:'no-store',signal:controller.signal,...options});
    if(!response.ok)throw new Error('Leaderboard unavailable');
    return await response.json();
  }finally{clearTimeout(timeout);}
}
export async function readWorldRecords(){
  const result=await request(),records={};
  for(const map of MAPS)if(valid(result?.[map]))records[map]=result[map];
  return records;
}
export async function submitWorldRecord(map,seconds){
  const timeMs=Math.round(seconds*1000);
  if(!MAPS.includes(map)||!Number.isInteger(timeMs)||timeMs<17000||timeMs>300000)return {records:await readWorldRecords(),newRecord:false};
  const existing=await readWorldRecords();
  if(existing[map]&&existing[map].timeMs<=timeMs)return {records:existing,newRecord:false};
  try{
    const saved=await request('/'+map,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({timeMs,achievedAt:{'.sv':'timestamp'}})});
    if(valid(saved))return {records:{...existing,[map]:saved},newRecord:true};
  }catch(err){
    // Rules reject slower submissions, including a simultaneous faster racer.
    const records=await readWorldRecords();
    if(records[map]&&records[map].timeMs<=timeMs)return {records,newRecord:false};
    throw err;
  }
  const records=await readWorldRecords();return {records,newRecord:records[map]?.timeMs===timeMs};
}
export const recordDate=timestamp=>new Intl.DateTimeFormat('en-CA',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(timestamp));
