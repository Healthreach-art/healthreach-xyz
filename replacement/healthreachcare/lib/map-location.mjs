export function validMapPoint(point){return !!point&&Number.isFinite(point.latitude)&&Number.isFinite(point.longitude)&&point.latitude>=-90&&point.latitude<=90&&point.longitude>=-180&&point.longitude<=180;}
export function mapEmbed(point){const params=new URLSearchParams({layer:'mapnik'});if(validMapPoint(point)){const lat=point.latitude,lon=point.longitude,delta=Math.max(.0012,Math.min(.025,(Number.isFinite(point.accuracy)?point.accuracy:0)*2/111320)),lonDelta=delta/Math.max(.3,Math.cos(lat*Math.PI/180));params.set('bbox',[Math.max(-180,lon-lonDelta),Math.max(-90,lat-delta),Math.min(180,lon+lonDelta),Math.min(90,lat+delta)].join(','));params.set('marker',lat+','+lon);}else params.set('bbox','16,-35,33,-22');return 'https://www.openstreetmap.org/export/embed.html?'+params;}

// A reverse-geocoded street is a suggestion, not a replacement for the GPS pin.
export function locationDistanceMetres(a,b){
 if(!validMapPoint(a)||!validMapPoint(b))return null;
 const radians=x=>x*Math.PI/180,dLat=radians(b.latitude-a.latitude),dLon=radians(b.longitude-a.longitude);
 const h=Math.sin(dLat/2)**2+Math.cos(radians(a.latitude))*Math.cos(radians(b.latitude))*Math.sin(dLon/2)**2;
 return 6371000*2*Math.asin(Math.sqrt(Math.min(1,h)));
}
export function locationAccuracyMessage(point,suggestion){
 const distance=locationDistanceMetres(point,suggestion);
 if(!Number.isFinite(point?.accuracy)||point.accuracy>50)return 'Device location may be approximate. Check the pin and adjust it if needed.';
 if(distance!==null&&distance>Math.max(50,point.accuracy*2))return 'The suggested street is not close to your GPS pin. Correct the address text and keep or adjust the actual pin.';
 return 'Location captured. Check the house number and map pin before saving.';
}
// Browser geolocation may initially return Wi-Fi/cell-based estimates. Sample
// until the device reports a useful fix or the bounded acquisition window ends.
export function captureDeviceLocation(geo,{targetAccuracy=25,timeout=15000,setTimer=setTimeout,clearTimer=clearTimeout}={}){
 return new Promise((resolve,reject)=>{
  if(!geo?.getCurrentPosition){reject(Error('Device location is unavailable. Enter your address manually.'));return;}
  let best=null,watchId=null,timer=null,finished=false;
  const cleanup=()=>{if(timer!==null)clearTimer(timer);if(watchId!==null)geo.clearWatch?.(watchId);};
  const finish=error=>{if(finished)return;finished=true;cleanup();if(best)resolve(best);else reject(Error(error?.code===1?'Location permission unavailable. Enter your address manually.':'Unable to capture location. Enter your address manually or retry.'));};
  const sample=p=>{if(finished)return;const c=p?.coords||{},point={latitude:c.latitude,longitude:c.longitude,accuracy:c.accuracy,source:'device'};if(!validMapPoint(point)||!Number.isFinite(point.accuracy)||point.accuracy<0)return;if(!best||point.accuracy<best.accuracy)best=point;if(best.accuracy<=targetAccuracy||!geo.watchPosition)finish();};
  const options={enableHighAccuracy:true,timeout,maximumAge:0};
  timer=setTimer(()=>finish(),timeout);
  try{if(typeof geo.watchPosition==='function'){watchId=geo.watchPosition(sample,error=>{if(error?.code===1)finish(error);},options);if(finished&&watchId!==null)geo.clearWatch?.(watchId);}
   else geo.getCurrentPosition(sample,finish,options);
  }catch(error){finish(error);}
 });
}
