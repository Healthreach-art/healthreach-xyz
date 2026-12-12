// Keep the 20-second driver offer window responsive. Slow only inactive views.
export function workspacePollInterval(role,{driverOnline=false,patientTracking=false}={}){
  if(role==='Driver')return driverOnline?4000:15000;
  if(role==='Patient')return patientTracking?8000:30000;
  return 15000;
}

// Schedule the next refresh only after the previous one settles. Visibility
// changes may request an immediate refresh, but never overlap it. Back off
// after failed requests without making an online driver miss an offer window.
export function createWorkspacePoller({refresh,interval,isVisible=()=>true,setTimer=setTimeout,clearTimer=clearTimeout}){
  let timer=null,running=false,stopped=true,failures=0;
  const cancel=()=>{if(timer!==null){clearTimer(timer);timer=null;}};
  function schedule(delay){cancel();if(!stopped)timer=setTimer(()=>{timer=null;void tick();},delay);}
  async function tick(){
    if(stopped||running)return;
    if(!isVisible()){schedule(interval);return;}
    running=true;
    try{const result=await refresh();failures=result===false?Math.min(failures+1,3):0;}
    catch{failures=Math.min(failures+1,3);}
    finally{running=false;if(!stopped)schedule(interval===4000?interval:Math.min(interval*2**failures,60000));}
  }
  return {start(){if(!stopped)return;stopped=false;schedule(0);},resume(){if(!stopped&&!running)schedule(0);},stop(){stopped=true;cancel();}};
}
