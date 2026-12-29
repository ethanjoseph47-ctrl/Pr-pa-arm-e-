import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const $=id=>document.getElementById(id);
const supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
let user=null, profile=null, sessions=[], feedbacks=[], channel=null;
const toast=(s)=>{const el=$('toast');el.textContent=s;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2800)};
const msg=s=>$('authMsg').textContent=s;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function showApp(){ $('authView').hidden=true;$('appView').hidden=false;$('welcome').textContent=`Connecté : ${profile.display_name} · ${profile.role==='coach'?'Coach':'Élève'}`;$('profileName').textContent=profile.display_name;$('profileRole').textContent=profile.role==='coach'?'COACH':'ÉLÈVE';$('newSessionBtn').hidden=profile.role!=='coach'; }
async function load(){
 const [s,f]=await Promise.all([
  supabase.from('sessions').select('*').order('session_date',{ascending:false}),
  supabase.from('feedback').select('*, sessions(title)').order('created_at',{ascending:false})
 ]);
 if(s.error||f.error){toast(s.error?.message||f.error?.message);return}
 sessions=s.data||[];feedbacks=f.data||[];render();
}
function render(){
 $('sessionList').innerHTML=sessions.length?sessions.map(x=>`<article class="session"><div class="meta">${esc(x.session_date||'Date à définir')} · <span class="pill">${esc(x.status||'PUBLIÉE')}</span></div><h3>${esc(x.title)}</h3><pre>${esc(x.body)}</pre>${profile.role==='student'?`<button class="primary small" data-feedback="${x.id}">Faire mon bilan</button>`:''}</article>`).join(''):'<div class="panel muted">Aucune séance pour le moment. Ethan peut créer la première mission.</div>';
 $('feedbackList').innerHTML=feedbacks.length?feedbacks.map(f=>`<article class="feedback"><div class="meta">${new Date(f.created_at).toLocaleString('fr-FR')}</div><h3>${esc(f.sessions?.title||'Séance')}</h3><p><b>Difficulté :</b> ${f.difficulty}/10 · <b>Douleur :</b> ${esc(f.pain)}</p><p>${esc(f.comment||'Aucun commentaire')}</p></article>`).join(''):'<div class="panel muted">Aucun bilan reçu.</div>';
 document.querySelectorAll('[data-feedback]').forEach(b=>b.onclick=()=>openFeedback(b.dataset.feedback));
}
function openFeedback(id){
 const s=sessions.find(x=>x.id===id);if(!s)return;
 const comment=prompt(`Bilan pour « ${s.title} » — décris ton ressenti :`);if(comment===null)return;
 const diff=Number(prompt('Difficulté de 1 à 10 ?', '5'));if(!Number.isInteger(diff)||diff<1||diff>10){toast('Note invalide (1 à 10).');return}
 const pain=prompt('Douleur ou gêne ? (Aucune / Légère gêne / Douleur)','Aucune')||'Non précisé';
 submitFeedback(id,comment,diff,pain);
}
async function submitFeedback(session_id,comment,difficulty,pain){
 const {error}=await supabase.from('feedback').insert({session_id,student_id:user.id,comment,difficulty,pain});
 if(error)toast(error.message);else{toast('Bilan transmis à Ethan.');await load();switchTab('feedback')}
}
function switchTab(name){document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));['session','feedback','profile'].forEach(t=>$(`${t}Tab`).hidden=t!==name)}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
async function enter(u){
 user=u;const {data,error}=await supabase.from('profiles').select('*').eq('id',u.id).single();
 if(error||!data){msg("Profil absent. Déconnecte-toi puis crée ton compte en choisissant ton rôle.");return}
 profile=data;showApp();await load();
 if(channel)await supabase.removeChannel(channel);
 channel=supabase.channel('mission-prepa-live').on('postgres_changes',{event:'*',schema:'public',table:'sessions'},async payload=>{await load();if(payload.eventType==='INSERT')notify('Nouvelle séance',payload.new.title)}).on('postgres_changes',{event:'INSERT',schema:'public',table:'feedback'},async()=>{await load();if(profile.role==='coach')notify('Nouveau bilan','Louis a transmis son ressenti.')}).subscribe();
}
function notify(title,body){if('Notification'in window&&Notification.permission==='granted'&&document.visibilityState==='visible')new Notification(title,{body})}
$('loginBtn').onclick=async()=>{const {data,error}=await supabase.auth.signInWithPassword({email:$('email').value,password:$('password').value});if(error)msg(error.message);else await enter(data.user)};
$('signupBtn').onclick=async()=>{
 const email=$('email').value,password=$('password').value;if(password.length<6){msg('Mot de passe : 6 caractères minimum.');return}
 const role=prompt('Rôle : écris coach pour Ethan ou student pour Louis','student');if(!['coach','student'].includes(role)){msg('Rôle invalide.');return}
 const display_name=role==='coach'?'Ethan':'Louis';
 const {data,error}=await supabase.auth.signUp({email,password,options:{data:{display_name,role}}});
 if(error){msg(error.message);return}
 if(data.session){await enter(data.user)}
 else msg('Compte créé. Confirme ton e-mail, puis connecte-toi. Ton profil sera créé automatiquement.');
};
$('logoutBtn').onclick=async()=>{await supabase.auth.signOut();location.reload()};
$('newSessionBtn').onclick=()=>{$('editor').hidden=!$('editor').hidden};
$('cancelEditBtn').onclick=()=>{$('editor').hidden=true};
$('publishBtn').onclick=async()=>{
 const title=$('sessionTitle').value.trim(),body=$('sessionBody').value.trim();if(!title||!body){toast('Ajoute un titre et le programme.');return}
 const {error}=await supabase.from('sessions').insert({title,body,session_date:$('sessionDate').value||null,created_by:user.id,status:'PUBLIÉE'});
 if(error)toast(error.message);else{$('editor').hidden=true;$('sessionTitle').value='';$('sessionBody').value='';toast('Séance publiée.');await load()}
};
async function enableNotifications(){if(!('Notification'in window)){toast('Notifications non prises en charge par ce navigateur.');return}const p=await Notification.requestPermission();toast(p==='granted'?'Notifications autorisées.':'Autorisation non accordée.')}
$('notifyBtn').onclick=enableNotifications;$('profileNotifyBtn').onclick=enableNotifications;
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
const {data:{session}}=await supabase.auth.getSession();if(session)await enter(session.user);
supabase.auth.onAuthStateChange((_event,s)=>{if(s&&!user)enter(s.user)});
