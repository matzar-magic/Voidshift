// Individually layered, two-tone portraits. The same art is used for cards and counters.
const colors=['#ef6a50','#f69f39','#66ccc7','#ff742d','#b2ca75','#c8b3fb',
  '#77c9d1','#ffd264','#db7640','#cb97c8','#6da3ef','#fe6451',
  '#ffa948','#db5940','#c58be4','#d1d39b','#60d1e9','#d99c44',
  '#8bbdd5','#f2d89e','#ae8cf6','#ff4931','#ffbc53','#ed9852',
  '#a6c596','#eeb77b','#779bcc','#ce7ba2','#66cfbe','#aa83d4','#ff934c','#dcca95',
  '#64c4f7','#eb5340','#e8af46','#64aead','#8d85e8','#daa269','#80ba74','#71ebf7']
const D='#101214',M='#343638',L='#fff1cd',C='currentColor'
const hood=<path d="M5 88L15 42 27 15 46 5 64 9 78 21 91 64 89 92 68 77 78 44 62 22 42 24 24 45 32 77Z" fill={M}/>
const lenses=[31,67].map(x=><g key={x}>
  <circle cx={x} cy="43" r="15" fill={D} stroke={M} strokeWidth="2"/>
  <circle cx={x} cy="43" r="11" fill={C}/>
  <circle cx={x} cy="43" r="9" fill="#211814"/>
  <path d={'M'+(x-8)+' 44q1-12 13-7l-6 2z'} fill={L}/>
  <path d={'M'+(x+8)+' 42q0 11-11 9z'} fill={C}/>
</g>)
function Shell({id}:{id:number}){
  switch(id){
    case 3: return <>
      {hood}<path d="M14 67L14 38 29 15 51 9 72 22 82 43 78 69 60 81 37 81Z"/>
      <path d="M21 32L35 21 61 24 74 35 50 30Z" fill={M}/>{lenses}
      <path d="M49 42L63 65 76 59 81 70 66 82 39 85 17 74 19 63 36 66Z" fill={M}/>
      <path d="M37 67L49 46 59 68M12 61L26 58 31 76 17 81Z"/>
      <circle cx="49" cy="73" r="15" stroke="#6b6861" strokeWidth="2"/>
      <circle cx="49" cy="73" r="11" stroke={C} strokeWidth="1.5"/>
      {[67,71,75,79].map(y=><path key={y} d={'M42 '+y+'h14'} stroke={M} strokeWidth="2"/>)}
    </>
    case 6: return <>
      <path d="M14 38L29 11H64L83 29V64L67 81H32L16 63Z" fill={M}/>
      <path d="M15 37L30 13H64L74 21 37 24 23 43Z" fill={C}/>
      <path d="M12 32L69 25 86 37 78 53 24 63 11 52ZM34 60L65 56 60 76H40Z"/>
      <circle cx="43" cy="43" r="19" stroke={M} strokeWidth="3"/>
      <circle cx="43" cy="43" r="14" fill={C}/><circle cx="42" cy="43" r="9" fill={L}/>
      <path d="M19 48H9V29L14 25 12 9H16L19 28M82 34H89V48H83Z"/>
      <path d="M36 64h21M37 68h19M39 72h16" stroke={C}/></>
    case 12: return <>
      <path d="M9 34L22 14 42 6 66 9 82 22 88 51 78 73 58 84 26 74 13 61Z" fill={L}/>
      <path d="M50 10L69 16 81 27 87 49 75 76 58 82 32 77 53 70Z" fill="#998676"/>
      <path d="M7 39H17V61H7ZM81 34H92V58H81Z"/>
      <path d="M11 41Q12 21 39 19Q76 16 76 48Q76 73 43 72Q10 70 11 41" stroke={M} strokeWidth="4"/>
      <path d="M15 39Q13 24 42 23Q73 21 71 52L68 58 63 52 59 55 54 46 45 51 41 47 28 54 23 52 17 55Z" fill={C}/>
      <path d="M17 40L23 29 38 25 52 26 30 30Z" fill={L}/>
      <path d="M16 57L38 64 65 61 58 67 34 68ZM21 78L68 84 76 75 86 75 78 89 57 94 18 86Z" fill={M}/>
      <path d="M10 72L41 82 60 82 38 86 11 78Z" fill={L}/></>
    case 15: return <>
      <path d="M11 39L23 15 55 9 76 25 82 67 61 78 38 58Z"/>
      <path d="M11 42L53 25 65 47 40 58 7 85 19 53Z" fill={L}/>
      <path d="M10 82L35 49 51 59 37 61Z" fill="#8e8363"/>
      <circle cx="39" cy="43" r="13"/><circle cx="39" cy="43" r="9" stroke={C} strokeWidth="2"/>
      <path d="M32 44L35 37 44 37Z" fill={L}/>
      <path d="M1 37L18 26 29 5 66 2 74 17 97 24 50 27Z"/>
      <path d="M20 22L57 16 73 16 74 20 18 29Z" fill={M}/></>
    case 20: return <>
      {hood}<path d="M20 62L27 36 46 19 63 24 76 46 58 83 48 94 25 74Z"/>
      <path d="M27 60L34 32 49 21 64 26 51 23 38 34ZM32 45L47 51 44 55 36 53ZM52 51L66 44 62 52 55 55ZM17 47L20 26 42 7 61 10 43 13 28 26Z" fill={C}/>
      <path d="M24 64L51 89 75 62 69 81 51 97M0 79L19 65 8 81 2 98M82 59L91 38 89 70 95 92Z" fill={C} opacity=".6"/></>
    case 21: return <>
      <path d="M13 44Q14 5 57 6Q90 7 88 49L79 69 56 84 25 79Z"/>
      <path d="M18 45Q19 11 53 10Q78 10 85 33L76 60 64 71 27 76Z" fill={C}/>
      <path d="M17 36L25 20 36 14 51 12 36 21 32 35M37 36L56 11 62 13 48 36Z" fill={L}/>
      <path d="M10 40L20 33 67 29 77 45 62 54 12 59Z"/>
      <path d="M15 43L20 37 61 33 29 38 21 45ZM27 76L47 76 67 65 61 78 37 85" fill={L}/>
      <circle cx="72" cy="43" r="6" fill={M}/>
      <path d="M16 61L41 59 49 64 26 65M20 68L44 67 39 71H23Z"/></>
    case 23: return <>
      <path d="M12 8L39 23 62 21 86 7 82 42 88 55 79 56 83 65 56 83H42L16 65 21 58 11 53 18 41Z" stroke={D} strokeWidth="4" fill={C}/>
      <path d="M63 26L84 13 73 37M17 14L34 29 22 36ZM42 23L48 39 51 22M54 23L55 33 61 22M30 50L14 49 26 55M66 51L82 47 73 54M61 60L81 55 76 60Z"/>
      <path d="M20 40L40 44 41 53 29 52ZM55 45L75 40 69 50 54 53Z"/>
      <path d="M44 56L33 59 25 67 40 78 56 78 70 64 54 57 47 36Z" fill={L}/>
      <path d="M44 56H53L49 62 54 65H49L43 66 47 62Z"/>
      <path d="M29 44L37 46 36 49H32ZM59 46L67 44 65 48 60 49Z" fill="#b9df88"/></>
  }
}
function Human({id}:{id:number}){
  const beard=[1,5,8,22,25,30,31,37].includes(id)
  const long=[0,2,4,5,7,9,11,13,16,18,24,27,28,34,35,36,39].includes(id)
  const pale=[1,5,11,22,24,25,30,31].includes(id)
  const skin=[2,7,17,19,27,33,35,38].includes(id)?'#ba7148':long?'#e1ac79':'#cf925d'
  const hair=pale?'#baa98b':[4,8].includes(id)?'#ad4821':id===16?C:'#252529'
  return <>
    {long&&<path d="M9 82L16 56 15 39 23 16 40 8 58 6 75 14 81 32 81 51 94 75 66 80 37 62Z" fill={hair} stroke={D} strokeWidth="4"/>}
    <path d="M20 38L27 23 57 18 74 35 69 57 61 73 43 80 30 73 26 59 21 53Z" fill={skin} stroke={D} strokeWidth="3"/>
    <path d="M65 34L69 51 60 68 44 74 33 66 26 44 30 27 41 23Z" fill={L} opacity=".35"/>
    <path d="M23 27L58 17 72 37 62 68 43 79 52 68 51 56 63 50 57 39 42 33 33 36 23 34Z" fill="#592e25" opacity=".8"/>
    <path d="M25 42L38 44 37 49 27 47ZM45 44L63 40 56 47 45 49ZM40 45L34 58 43 59 45 56 39 55ZM32 64L46 61 53 64 41 66Z"/>
    <path d="M26 41L32 39 39 42 34 42ZM45 42L55 37 63 38 52 40Z"/>
    <path d="M28 45L35 46 31 47ZM48 46L55 44 51 47Z" fill={L}/>
    <path d="M26 50L34 51 31 56ZM28 29L36 24 28 39 23 40Z" fill={L} opacity=".7"/>
    {id!==17&&<path d={long?'M16 44L21 23 33 13 63 11 77 24 76 61 66 53 58 30 38 22 27 35 16 47Z':'M14 35L19 16 43 9 67 13 79 26 72 49 64 50 61 31 50 24 35 31 23 30Z'} fill={hair} stroke={D} strokeWidth="3"/>}
    {beard&&<><path d="M23 54L31 62 42 59 55 63 68 47 62 74 46 88 30 81Z" fill={hair} stroke={D} strokeWidth="2"/><path d="M32 66L41 64 49 66 40 68ZM52 68L61 61 56 72 43 83ZM30 70L38 79 31 76Z"/></>}
    {[10,14,19,26,38].includes(id)&&<path d="M24 67L34 60 41 61 48 59 58 67 46 64 40 65 34 64Z"/>}
    {id===0&&<><path d="M15 33L20 14 42 7 62 8 74 18 80 37 50 30Z" fill={L}/><path d="M35 11V26M28 18H42" stroke={C} strokeWidth="5"/><path d="M24 54L36 59 56 54 64 53 53 72 38 78 26 67Z" fill="#425458"/></>}
    {id===1&&<><path d="M6 38L19 27Q25 6 51 7Q76 8 80 29L86 36H53L26 34Z" fill={C} stroke={D} strokeWidth="3"/><path d="M24 26L28 16 39 10 34 24M3 36L24 30H52L16 32Z" fill={L}/><path d="M39 6L53 5 49 25 42 26Z" fill="#855223"/></>}
    {id===2&&<><path d="M15 47Q11 4 52 6Q86 7 81 44M75 41L72 63 58 70 43 70" fill="none" stroke={D} strokeWidth="6"/><path d="M65 37L77 32 83 43 80 55 69 60 64 54Z" fill={C} stroke={D} strokeWidth="3"/><path d="M77 36L86 5M72 46L72 54M40 69H50" stroke={D} strokeWidth="4"/></>}
    {id===4&&<path d="M15 56Q9 35 30 22L42 11 39 25 18 46ZM39 21Q56 28 68 50L58 28 73 44 64 19Z" fill="#fb7033"/>}
    {id===5&&<path d="M18 36L68 41 73 48 52 55 25 49ZM18 40L5 49 17 46Z"/>}
    {id===7&&<><path d="M9 80L16 31 20 17 35 5H64L81 24 90 84 66 78 61 34H26L24 77Z"/><path d="M16 27L56 25 82 32M15 22L58 20 79 27M69 40L66 67M72 44L70 63" stroke={C} strokeWidth="2"/><path d="M40 5L48 19 40 34 32 19Z" fill={C}/></>}
    {id===8&&<><path d="M13 29L15 15 39 4 57 11 71 26 68 39 51 23 26 28Z"/><path d="M55 29L53 44 43 54 54 49 55 59 63 41Z" fill={C}/></>}
    {id===9&&<><path d="M13 47L9 26 16 11 40 5 63 11 80 26 79 55 68 74 58 73 68 46 59 31 40 20 21 38Z"/><circle cx="63" cy="56" r="3" fill={C}/><path d="M15 28Q24 6 45 11L30 16Z" fill={C}/></>}
    {id===10&&<path d="M15 34L14 19 33 9 56 8 72 16 78 32 68 52 62 28 43 20 36 27Z"/>}
    {id===11&&<><path d="M6 34L23 12 57 5 78 15 86 44 62 36 41 28Z" fill={C}/><path d="M22 18L41 11 64 17 76 32 51 18Z" fill="#301815"/><path d="M18 29L63 49M43 40L57 52" stroke={D} strokeWidth="4"/><circle cx="51" cy="47" r="9"/></>}
    {id===13&&<><path d="M3 53L13 34 22 15 47 8 72 13 84 32 97 59 71 67 63 37 38 34 23 40 22 61Z"/>
      <path d="M9 3Q41 52 86 2Q80 25 41 37Q15 25 9 3M5 51L26 39 20 47ZM67 41L91 49 75 50ZM68 50L93 59 75 60Z" fill={C}/><path d="M20 53L34 57 49 59 65 50 54 77 40 82 26 73Z"/></>}
    {id===14&&<><path d="M1 38L22 29 17 2 68 4 70 24 93 29 69 31Z"/><path d="M22 23L68 18V23L22 28Z" fill={C}/></>}
    {id===16&&<><path d="M9 38L20 16 47 5 75 17 78 41 67 31 56 20 22 44 35 24Z" fill={C}/><path d="M46 39L61 32 66 49 49 59Z"/><circle cx="53" cy="45" r="5" fill={C}/><circle cx="53" cy="45" r="2" fill={L}/></>}
    {id===17&&<><path d="M20 39Q16 12 42 11Q69 11 71 38L52 28 27 31Z" fill={skin}/><path d="M36 11L39 32 47 13M16 84L53 94 74 68 88 76 78 97H16Z" fill={C}/></>}
    {id===18&&<><path d="M12 48Q11 9 43 7Q78 4 80 41L66 60 58 23 24 27Z" fill="#573833"/><g transform="translate(6 2) scale(.8 .6)">{lenses}</g></>}
    {id===19&&<path d="M18 34L15 25Q-2 12 22 11Q28 -2 41 7Q52 -3 65 10Q90 8 77 27L76 38 49 31Z" fill={L} stroke={D} strokeWidth="2"/>}
    {id===22&&<><path d="M17 34L8 4 31 18 44 2 61 17 81 4 71 33 44 28Z" fill={C} stroke={D} strokeWidth="3"/><path d="M43 10L48 19 42 26 37 19Z"/></>}
  </>
}
function Gear({id}:{id:number}){
  switch(id){
    case 24: return <>
      <path d="M17 25L29 7 62 3 82 22 63 18 42 13Z" fill={L}/><path d="M14 37L38 42 43 40 61 36 59 51 46 53 40 46 37 52 24 52Z"/>
      <path d="M22 42L35 44 26 49ZM46 43L57 40 48 48Z" fill={C}/><path d="M20 70L45 81 72 69 67 85 43 91 23 84Z" fill={C}/>
      <path d="M22 77L44 86 66 78" stroke={D} strokeWidth="2" fill="none"/></>
    case 25: return <>
      <circle cx="52" cy="45" r="13" stroke={C} strokeWidth="3"/><circle cx="52" cy="45" r="9" fill="#573e2b"/>
      <path d="M52 38V45L57 47M64 47Q73 67 81 54L81 35" fill="none" stroke={L} strokeWidth="2"/><path d="M15 22L33 8 68 20 57 7 32 3Z" fill={L}/></>
    case 26: return <>
      <path d="M0 39L22 24 21 9 44 10 64 5 77 25 99 32 52 34Z"/><path d="M21 25L74 21 76 25 19 30Z" fill={C}/>
      <path d="M0 88L23 80 10 55 42 80 70 52 83 92 44 98Z"/><path d="M12 58L39 79 21 74M73 56L50 81 64 79Z" fill={C}/></>
    case 27: return <>
      <path d="M7 39L11 12 27 16 32 3 52 11 67 4 77 18 88 17 74 40 51 20 23 34Z"/>
      <path d="M9 29L15 19 42 21 24 22ZM78 31L62 13 77 18Z" fill={L}/>
      <path d="M32 79L46 85 63 78 61 94 46 88 32 94Z" fill={C}/>
      <path d="M75 100L92 31" stroke={L} strokeWidth="2"/></>
    case 28: return <>
      <path d="M11 40L14 17 37 6 65 9 83 21 85 33 49 28 8 35Z" fill={C} stroke={D} strokeWidth="3"/>
      <circle cx="41" cy="21" r="12"/><circle cx="41" cy="21" r="7" fill={L}/>
      <path d="M21 58L42 61 72 49 66 68 48 81 30 74Z" fill={M}/>
      <path d="M22 62L42 70 70 55" stroke={C} strokeWidth="3" fill="none"/></>
    case 29: return <>
      <path d="M18 45L15 23 25 8 66 9 80 23 76 53 63 46 62 21 41 25Z" fill={M}/>
      <path d="M11 39L67 30 77 45 26 53Z"/><path d="M23 45L67 37M57 16L74 26V43M66 54L56 61V71" fill="none" stroke={C} strokeWidth="3"/></>
    case 30: return <>
      <path d="M14 32L14 11 55 6 70 12 79 34Z"/><path d="M16 24L76 23" stroke={C} strokeWidth="5"/>
      <path d="M14 48L42 58 75 44 70 69 55 81 30 77Z" fill={D}/><circle cx="44" cy="65" r="9" stroke={C} strokeWidth="2"/><path d="M44 60L44 69" stroke={L} strokeWidth="3"/></>
    case 31: return <>
      <path d="M8 52L10 15 37 5 58 10 71 8 84 21 82 64 70 57 62 21 47 27 27 15 21 46Z" fill={L}/>
      <path d="M26 69L42 83 64 72 52 100 37 100Z" fill={L}/><path d="M46 81V99" stroke={D} strokeWidth="2"/></>
    case 32: return <>
      <path d="M11 32L31 7 68 12 86 46 59 84 33 77Z" stroke={D} strokeWidth="5" fill="#304960"/>
      <path d="M13 31L33 9 40 44ZM42 43L67 15 81 46ZM43 47L56 78 34 74Z" fill={C}/>
      <path d="M14 33L42 46 34 73ZM45 42L62 14 67 16Z" fill={L}/></>
    case 33: return <>
      <path d="M4 35L16 28 20 12 52 5 79 17 87 38 64 31Z" fill={C} stroke={D} strokeWidth="4"/>
      <path d="M41 10V27M33 18H50" stroke={L} strokeWidth="5"/>
      <path d="M17 70L41 81 79 63 73 79 45 94Z" fill={C}/></>
    case 34: return <>
      <path d="M7 39L16 18 43 6 72 15 83 40 68 34 29 34Z" fill={C}/>
      <path d="M0 40L44 26 79 32 52 34Z"/><path d="M28 17L55 19 41 27Z" fill={L}/>
      <path d="M12 88L32 72 40 80 27 98Z" fill={C}/></>
    case 35: return <>
      <path d="M6 38Q7 7 40 5L68 14 85 38 51 23Z" fill={M}/>
      <path d="M25 14L60 10V26L23 29Z" fill={L}/><path d="M29 19L52 16M30 23L45 21" stroke={D} strokeWidth="2"/>
      <circle cx="69" cy="72" r="11"/><path d="M63 81L59 100H69L74 81Z" fill={C}/></>
    case 36: return <>
      {hood}<path d="M17 38L42 42 71 34 58 54 38 51 22 52Z"/>
      <path d="M19 41L37 47 31 48ZM47 46L60 41 55 47ZM41 22L48 31 41 39 36 31Z" fill={C}/>
      <path d="M14 49L9 70 18 77 23 63M73 44L68 72 78 82 85 59Z" fill={C}/></>
    case 37: return <>
      <path d="M9 26L26 8 62 2 76 30 38 24Z" fill="#59452b"/>
      <g transform="translate(-1 4) scale(.93 .94)">{lenses}</g>
      <path d="M3 73L22 80 33 98H15ZM63 98L78 72 93 86 85 99Z" fill={C}/></>
    case 38: return <>
      <path d="M6 40L20 14 33 8 81 12 83 24 68 32Z" fill="#3b5138" stroke={D} strokeWidth="3"/>
      <path d="M32 15L50 13 42 25Z" fill={C}/><path d="M19 58L34 54M53 51L66 48M57 57L64 55" stroke="#37452e" strokeWidth="4"/></>
    case 39: return <>
      <path d="M12 31L22 9 62 4 85 24 87 61 69 82 30 85 11 63Z" fill="#36778c" fillOpacity=".56" stroke={L} strokeWidth="4"/>
      <path d="M11 36L24 12 44 8 26 17 16 48M82 34L61 70 77 59ZM20 69L48 78 62 77 34 83Z" fill={C}/></>
    default: return null
  }
}
export function Portrait({id}:{id:number}){
  return <div className="portrait" style={{color:colors[id]}}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill={D}>
      <circle cx="50" cy="48" r="47" fill={C} opacity=".34"/>
      <path d="M0 80L45 4 18 72 100 17V0H0Z" opacity=".2"/>
      <path d="M-5 100L2 84 26 70 27 63 64 60 78 71 105 85V101Z"/>
      <path d="M3 94L7 85 24 77 43 98 32 80 48 90 70 68 91 81 69 79 61 99 5 100Z" fill={M}/>
      <path d="M3 94L6 83 23 74 8 86ZM74 70L99 80 103 93 82 79Z" fill={C}/>
      {[3,6,12,15,20,21,23].includes(id)?<Shell id={id}/>:<Human id={id}/>}
      {id>=24&&<Gear id={id}/>}
      <path d="M0 99V87L14 80 31 98 42 97 64 93 83 73 92 79 100 100Z" opacity=".7"/>
    </svg>
  </div>
}
