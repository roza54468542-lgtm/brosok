// Голоса Gemini: у каждого персонажа свой, пока не кончатся
const M=['Puck','Fenrir','Orus','Iapetus','Umbriel','Achird','Rasalgethi','Alnilam','Zubenelgenubi','Sadachbia','Sadaltager','Schedar','Charon'],F=['Aoede','Leda','Zephyr','Callirrhoe','Autonoe','Despina','Erinome','Laomedeia','Pulcherrima','Achernar','Vindemiatrix','Sulafat','Kore'];
const P={male:M,female:F,oldman:['Algieba','Enceladus','Sadaltager','Schedar','Charon'],oldwoman:['Gacrux','Vindemiatrix','Sulafat','Pulcherrima'],boy:['Leda','Zephyr','Puck'],girl:['Leda','Zephyr','Laomedeia'],monster:['Algenib','Fenrir','Alnilam','Orus'],old:['Algieba','Enceladus'],child:['Leda','Zephyr']};
const hash=s=>[...(s||'')].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
export const female=v=>['female','oldwoman','girl','child','boy'].includes(v);
export function pickVo(kind,name,used=[]){const p=P[kind]||M,h=hash(name);const wide=[...p,...(female(kind)?F:M)];for(const L of[p,wide]){const f=L.filter(v=>!used.includes(v));if(f.length)return f[h%f.length]}return p[h%p.length]}
