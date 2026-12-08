export const image = (id, width = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;
export const pictures = [
  'photo-1530143311094-34d807799e8f',
  'photo-1552674605-db6ffd4facb5',
  'photo-1461896836934-ffe607ba8211',
  'photo-1551632811-561732d1e306',
  'photo-1476480862126-209bfaa8edc8',
  'photo-1547347298-4074fc3086f0',
  'photo-1517649763962-0c623066013b',
  'photo-1502680390469-be75c86b636f',
  'photo-1502904550040-7534597429ae',
  'photo-1483721310020-03333e577078',
  'photo-1530549387789-4c1017266635',
  'photo-1538805060514-97d9cc17730c'
];
const albums = [
  {id:'desafio-da-cidade',title:'Desafio da cidade',category:'Corrida',location:'São Paulo, SP',date:'2026-12-06',cover:image(pictures[2]),coverPosition:'center',description:'A energia da largada. O ritmo de cada quilômetro. O seu melhor na linha de chegada.',price:24.90,featured:true,photoIndexes:[2,4,1,5,11,3,9,0,4,5,2,11]},
  {id:'entre-trilhas',title:'Entre trilhas e montanhas',category:'Trail',location:'Mantiqueira, SP',date:'2026-12-05',cover:image(pictures[3]),coverPosition:'center',description:'Novos caminhos, ar puro e a liberdade de ir um pouco mais longe.',price:29.90,featured:true,photoIndexes:[3,9,4,11,3,1,9,4]},
  {id:'pedal-de-domingo',title:'Pedal de domingo',category:'Ciclismo',location:'São Paulo, SP',date:'2026-11-29',cover:image(pictures[6]),coverPosition:'center',description:'Cada curva conta uma história. Reviva os melhores momentos do seu pedal.',price:24.90,featured:true,photoIndexes:[6,8,6,3,8,6,9,8]},
  {id:'primeira-luz',title:'Primeira luz, última onda',category:'Surf',location:'Santos, SP',date:'2026-11-28',cover:image(pictures[7]),coverPosition:'center',description:'Aquele encontro entre você, o mar e o instante perfeito.',price:29.90,featured:true,photoIndexes:[7,0,7,10,0,7]},
  {id:'ritmo-no-parque',title:'Ritmo no parque',category:'Corrida',location:'São Paulo, SP',date:'2026-11-22',cover:image(pictures[4]),coverPosition:'center',description:'O parque, a sua turma e mais uma manhã para guardar.',price:19.90,featured:false,photoIndexes:[4,11,9,1,5,4]},
  {id:'linha-de-chegada',title:'Além da linha de chegada',category:'Corrida',location:'Curitiba, PR',date:'2026-11-15',cover:image(pictures[5]),coverPosition:'center',description:'O esforço vira conquista. E a conquista merece uma boa foto.',price:24.90,featured:false,photoIndexes:[5,2,11,4,1,9]}
];
export const seed = {
  settings:{name:'DroneCamPro',bio:'Por trás de cada foto, um olhar atento ao que faz aquele instante ser seu. Esta é uma prévia do espaço da DroneCamPro: um lugar para transformar movimento, emoção e pequenas grandes conquistas em lembranças.',instagram:'https://www.instagram.com/dronecampro/',hero:image(pictures[1],2400)},
  albums:albums.map(({photoIndexes,...album})=>({...album,published:true,demo:true})),
  photos:albums.flatMap(album=>album.photoIndexes.map((idx,i)=>({id:album.id+'-'+(i+1),albumId:album.id,title:'Registro '+String(i+1).padStart(3,'0'),preview:image(pictures[idx]),original:image(pictures[idx],2400),bibs:[String([123,247,308,412,528,637][i%6])],demo:true,width:1600,height:i%3===0?2100:1100})))
};
