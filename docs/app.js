'use strict';
const engine = faceapi.tf.setBackend('cpu');
const $ = id => document.getElementById(id);
const profiles = new Map();
let events = [], nextId = 1, camera, mic, models, busy = false, revision = 0;
const stop = stream => stream?.getTracks().forEach(t => t.stop());
function closeMedia() {
  stop(camera); stop(mic);
  $('video').srcObject = camera = mic = null;
}
function route() {
  revision++;
  closeMedia();
  const pages = [...document.querySelectorAll('section')];
  const page = pages.find(p => p.id === location.hash.slice(1)+'Page') || $('homePage');
  pages.forEach(p => p.hidden = p !== page);
  $('voiceResult').textContent = $('faceResult').textContent = '';
  refresh();
  window.scrollTo(0,0);
}
window.addEventListener('hashchange', route);
window.addEventListener('pagehide', () => { revision++; closeMedia(); });
$('clear').onclick = () => {
  if (confirm('Clear all profiles and history in this tab?')) {
    profiles.clear(); events = []; nextId = 1;
    document.querySelectorAll('input').forEach(i => i.value = '');
    location.hash='home'; route();
  }
};
function message(type, text, error=false) {
  const el = $(type+'Result');
  el.textContent = text;
  el.style.color = error ? '#b42318' : '#12529c';
}
function check(token) {
  if(token !== revision) throw Error('Cancelled');
}
async function run(type, task) {
  if (busy) return;
  busy = true;
  const token = revision;
  try { await task(token); }
  catch(e) {
    if(token === revision) message(type, e.name === 'NotAllowedError' ?
      'Allow access in browser settings and retry.' : e.message, true);
  } finally { busy=false; }
}
function media(options) {
  if (!navigator.mediaDevices) throw Error('Open this page over HTTPS or localhost.');
  return navigator.mediaDevices.getUserMedia(options);
}
function startCamera() {
  return run('face',async token=>{
    closeMedia();
    message('face','Allow camera access to continue.');
    camera = await media({video:{facingMode:'user', width:640, height:480}});
    if(token!==revision) return closeMedia();
    $('video').srcObject=camera;
    await $('video').play();
    message('face','Ready. Choose Register Face or Face Login.');
  });
}
async function captureFace(token) {
  const video=$('video');
  if(!camera || video.readyState<2) throw Error('Start the camera first.');
  message('face','Analyzing one frame on this device…');
  const frame=document.createElement('canvas');
  frame.width=video.videoWidth; frame.height=video.videoHeight;
  frame.getContext('2d').drawImage(video,0,0);
  closeMedia();
  try {
    await engine;
    if (!models) models=Promise.all([faceapi.nets.tinyFaceDetector,faceapi.nets.faceLandmark68Net,
      faceapi.nets.faceRecognitionNet].map(net=>net.loadFromUri('./model')));
    await models;
  } catch {
    models=null; throw Error('Model loading failed. Check the model folder and use a web server.');
  }
  check(token);
  const found=await faceapi.detectAllFaces(frame,new faceapi.TinyFaceDetectorOptions({inputSize:416,scoreThreshold:0.45}))
    .withFaceLandmarks().withFaceDescriptors();
  if(found.length!==1) throw Error('Restart the camera with exactly one face centered in good light.');
  return found[0].descriptor;
}
const sleep = ms => new Promise(resolve=>setTimeout(resolve,ms));
async function captureVoice(token) {
  const ctx = new AudioContext();
  try {
    await ctx.resume();
    message('voice','Allow microphone access to continue.');
    mic = await media({audio:true});
    check(token);
    const input=ctx.createMediaStreamSource(mic), fft=ctx.createAnalyser();
    fft.fftSize=2048; fft.smoothingTimeConstant=0.25;
    input.connect(fft);
    const bins=new Float32Array(fft.frequencyBinCount), samples=[];
    const start=performance.now();
    while(performance.now()-start<5000) {
      check(token);
      message('voice','Speak now · '+Math.ceil((5000-performance.now()+start)/1000)+' seconds');
      fft.getFloatFrequencyData(bins);
      const band=[];
      for(let i=0;i<24;i++) {
        const edge=k=>Math.round(110*Math.pow(56,k/24)*fft.fftSize/ctx.sampleRate);
        band.push(Math.max(-95,...bins.slice(edge(i),edge(i+1))));
      }
      if(Math.max(...band)>-55) {
        const mean=band.reduce((a,b)=>a+b)/band.length;
        samples.push(band.map(v=>v-mean));
      }
      await sleep(40);
    }
    if(samples.length<18) throw Error('Too little sound. Speak closer to the microphone.');
    return samples[0].map((_,i)=>samples.reduce((s,row)=>s+row[i],0)/samples.length);
  } finally { closeMedia(); await ctx.close(); }
}
function attempt(type, enroll) {
  return run(type,async token=>{
    const name=$(type+'Name').value.trim().toLowerCase();
    if(!/^[a-z0-9][a-z0-9_-]{0,23}$/.test(name)) throw Error('Use 1–24 letters or numbers. A dash or underscore is allowed after the first character.');
    const user=profiles.get(name), old=user?.[type];
    if(enroll && old) throw Error('Already registered. Try login or delete the profile under Users.');
    if(!enroll && !old) throw Error('Register this alias and method first.');
    const sample=await (type==='face'?captureFace(token):captureVoice(token));
    check(token);
    const label=type==='face'?'Face':'Voice';
    if(enroll) {
      const record=user||{id:nextId++,date:new Date().toLocaleString()};
      record[type]=sample; profiles.set(name,record);
      message(type,label+' registered for '+name+'. '+(type==='face'?'Restart the camera to log in.':'Repeat the phrase to log in.'));
    } else {
      const ok=type==='face'?faceapi.euclideanDistance(old,sample)<0.5:
        sample.reduce((s,v,i)=>s+v*old[i],0)/(Math.hypot(...sample)*Math.hypot(...old))>=0.94;
      events.unshift([name,label,ok?'Success':'Failed',new Date().toLocaleString()]);
      message(type,ok?label+' login successful (demo).':'No match. Please try again.',!ok);
    }
    refresh();
  });
}
function registerUser(){return attempt('voice',true)}
function loginUser(){return attempt('voice',false)}
function registerFace(){return attempt('face',true)}
function loginFace(){return attempt('face',false)}
function row(id,values){
  const tr=$(id).insertRow();
  values.forEach(value=>tr.insertCell().textContent=value);
  return tr;
}
function searchUser(){
  $('usersTable').replaceChildren();
  for(const [name,user] of profiles){
    if(!name.includes($('search').value.toLowerCase())) continue;
    const tr=row('usersTable',[user.id,name,user.date]);
    const button=document.createElement('button');
    button.textContent='Delete';
    button.onclick=()=>{
      if(confirm('Delete '+name+' and their history?')){
        profiles.delete(name); events=events.filter(e=>e[0]!==name); refresh();
      }
    };
    tr.insertCell().append(button);
  }
}
function refresh(){
  const success=events.filter(e=>e[2]==='Success');
  $('total').textContent=success.length;
  $('users').textContent=profiles.size;
  for(const type of ['face','voice']) $(type).textContent=success.filter(e=>e[1].toLowerCase()===type).length;
  $('history').replaceChildren();
  events.forEach(e=>row('history',e));
  searchUser();
}
function downloadPDF(){window.print()}
async function downloadExcel(){
  const rows=[['Alias','Method','Result','Time'],...events];
  await writeXlsxFile(rows.map(r=>r.map(value=>({value,type:String})))).toFile('SecurePass.xlsx');
}
route();
