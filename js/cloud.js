// Личные данные: герои, зал славы и вселенная. Живут в браузере и в облаке по личному коду
import {blank} from './uni.js';
const K='brosok.prof',KC='brosok.cloud';const AB='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const J=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
export let D={heroes:[],fallen:[],gone:[],uni:blank(),...J(K,{})};D.uni={...blank(),...D.uni};
export let code=J(KC,'');if(!/^[A-Z2-9]{16}$/.test(code)){code=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>AB[x%32]).join('');try{localStorage.setItem(KC,JSON.stringify(code))}catch{}}
export const pretty=()=>code.match(/.{4}/g).join('-');
let db;const idb=()=>db??=new Promise((ok,no)=>{const r=indexedDB.open('brosok',1);r.onupgradeneeded=()=>r.result.createObjectStore('pics');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(m,f)=>{const d=await idb();return new Promise((ok,no)=>{const q=f(d.transaction('pics',m).objectStore('pics'));q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})};
let F=null,st='',cb=()=>{};export const state=()=>st;export const onChange=f=>cb=f;const mem={};
async function fire(){if(F)return F;if(!window.FIREBASE)return null;return F=(async()=>{const f=await import('../vendor/firebase.js');const app=f.initializeApp(window.FIREBASE);const au=f.getAuth(app);await au.authStateReady?.();if(!au.currentUser)await f.signInAnonymously(au);return{f,db:f.getDatabase(app)}})().catch(e=>{F=null;throw e})}
const ref=(o,p)=>o.f.ref(o.db,`users/${code}/${p}`);
const once=(o,p)=>new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error('нет ответа')),12000);o.f.onValue(ref(o,p),s=>{clearTimeout(t);ok(s.val())},e=>{clearTimeout(t);no(e)},{onlyOnce:true})});
const local=()=>{try{localStorage.setItem(K,JSON.stringify(D))}catch(e){console.warn('профиль',e.message)}};
let sT;export function save(){local();cb();clearTimeout(sT);sT=setTimeout(async()=>{try{const o=await fire();if(!o){st='только этот браузер';return}await o.f.set(ref(o,'data'),JSON.stringify(D));st='сохранено в облаке'}catch(e){st='облако недоступно';console.warn('облако',e.message)}cb()},700)}
function merge(R){const gone=new Set([...(D.gone||[]),...(R.gone||[])]);const mg=(a,b)=>{const m=new Map;for(const h of[...a||[],...b||[]])if(!gone.has(h.id)&&(!m.has(h.id)||(h.at||0)>(m.get(h.id).at||0)))m.set(h.id,h);return[...m.values()]};D.fallen=mg(D.fallen,R.fallen);const f=new Set(D.fallen.map(h=>h.id));D.heroes=mg(D.heroes,R.heroes).filter(h=>!f.has(h.id));D.gone=[...gone].slice(-200);if((R.uni?.rev||0)>(D.uni.rev||0))D.uni={...blank(),...R.uni}}
export async function sync(){try{const o=await fire();if(!o){st='только этот браузер';return}const v=await once(o,'data');if(v){const was=JSON.stringify(D);merge(JSON.parse(v));local();if(JSON.stringify(D)!==was||was!==v)save()}else if(D.heroes.length||D.fallen.length||D.uni.rev)save();st='сохранено в облаке';cb()}catch(e){st='облако недоступно';console.warn('облако',e.message);cb()}}
export async function use(c){c=c.toUpperCase().replace(/[^A-Z2-9]/g,'');if(!/^[A-Z2-9]{16}$/.test(c))throw new Error('В коде должно быть 16 букв и цифр.');const o=await fire();if(!o)throw new Error('Облако не подключено.');const old=code;code=c;let v;try{v=await once(o,'data')}catch(e){code=old;throw e}if(!v){code=old;throw new Error('По этому коду ничего не найдено.')}localStorage.setItem(KC,JSON.stringify(code));merge(JSON.parse(v));save()}
export function hero(h){h={...h,at:Date.now()};if((D.gone||[]).includes(h.id))return;D.heroes=D.heroes.filter(x=>x.id!==h.id);D.heroes.push(h);save()}
export function fall(h){if(D.fallen.some(x=>x.id===h.id))return;D.heroes=D.heroes.filter(x=>x.id!==h.id);D.fallen.push({...h,at:Date.now()});save()}
export function drop(id){D.gone.push(id);D.heroes=D.heroes.filter(x=>x.id!==id);D.fallen=D.fallen.filter(x=>x.id!==id);save()}
export async function putPic(id,d){if(!id||!d||mem[id]===d)return;mem[id]=d;try{await tx('readwrite',s=>s.put(d,id))}catch{}try{const o=await fire();if(o)await o.f.set(ref(o,'pics/'+id),d)}catch(e){console.warn('картинка в облако',e.message)}}
export async function pic(id){if(!id)return null;if(mem[id])return mem[id];try{const d=await tx('readonly',s=>s.get(id));if(d)return mem[id]=d}catch{}try{const o=await fire();const d=o&&await once(o,'pics/'+id);if(d){mem[id]=d;tx('readwrite',s=>s.put(d,id)).catch(()=>{});return d}}catch{}return null}
export const has=id=>mem[id];
// удаление одной истории из летописи этого браузера
export function purge(title){const n=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[«»]/g,'').trim(),t=n(title);let hit=0;for(const k of['save']){const s=J('brosok.'+k,null);if(s&&n(s.story?.title)===t){localStorage.removeItem('brosok.'+k);hit=1}}const l=J('brosok.legacy',[]);const l2=l.filter(x=>n(x.title)!==t);if(l2.length!==l.length){localStorage.setItem('brosok.legacy',JSON.stringify(l2));hit=1}return hit}
