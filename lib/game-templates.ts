import type {GameKind,Category} from "./games";
export type GameTemplate={id:string;kind:GameKind;title:string;prompt:string;options:string[];correct_index:number;points:number;max_attempts:number;personalize:boolean};
const make=(kind:GameKind,id:string,title:string,prompt:string,options:string[],correct_index=0,points=10,personalize=false):GameTemplate=>({id,kind,title,prompt,options,correct_index,points,max_attempts:kind==="wheel"||kind==="box"?1:3,personalize});
export const gameTemplates:GameTemplate[]=[
 // Acertijos listos para publicar: una respuesta clara entre las opciones.
 make("riddle","amor","Un acertijo con amor","No se compra ni se guarda en una caja. Se hace más grande cuando lo compartimos. ¿Qué es?",["Una piedra","El amor","Un reloj"],1),
 make("riddle","abrazo","Sin palabras","No necesito hablar para decirte que estoy aquí; rodeo tu cuerpo y te doy calor. ¿Qué soy?",["Un mensaje","Un paraguas","Un abrazo"],2),
 make("riddle","estrella","Una luz en la noche","Brillo de noche, pero no soy una vela; estoy muy lejos y me puedes mirar desde la Tierra. ¿Qué soy?",["Una estrella","Una flor","Una moneda"],0),
 make("riddle","reloj","Nuestro tiempo","Tengo manecillas, pero no manos; cuento las horas que faltan para verte. ¿Qué soy?",["Una brújula","Un reloj","Un anillo"],1),
 make("riddle","foto","Un instante eterno","Puedo guardar una sonrisa sin hacer ruido; me miras años después y recuerdas aquel día. ¿Qué soy?",["Una fotografía","Un perfume","Una canción"],0),
 make("riddle","sombra","Siempre a tu lado","Te acompaño cuando hay luz, pero desaparezco en la oscuridad. Nunca puedes tocarme. ¿Qué soy?",["Una nube","Un reflejo en un charco","Una sombra"],2),
 make("riddle","eco","Tu voz regresa","Repito lo que dices sin entender ni una palabra, sobre todo en montañas y espacios vacíos. ¿Qué soy?",["Un eco","Un libro","Un sueño"],0),
 make("riddle","luna","Compañera nocturna","Doy vueltas alrededor de la Tierra, reflejo la luz del Sol y a veces parezco una media naranja. ¿Qué soy?",["El Sol","La Luna","Marte"],1),
 make("riddle","flor","Un detalle delicado","Tengo pétalos, puedo perfumar el aire y a veces me regalas para alegrar el día. ¿Qué soy?",["Un chocolate","Una carta","Una flor"],2),
 make("riddle","libro","Historias entre manos","Tengo hojas sin ramas y un lomo sin huesos; al abrirme, puedes viajar sin moverte. ¿Qué soy?",["Un libro","Un árbol","Un mapa"],0),
 make("riddle","lluvia","Un día para abrazarnos","Caigo de las nubes, mojo las calles y a veces nos regala una tarde bajo techo. ¿Qué soy?",["El viento","La lluvia","La luz"],1),
 make("riddle","corazon","Un ritmo especial","Estoy dentro de tu pecho, lato sin descanso y bombeo sangre. ¿Qué soy?",["Un pulmón","Un reloj","El corazón"],2),
 make("riddle","vela","Una noche de luz","Cuanto más tiempo doy luz, más pequeña me hago. Tengo mecha y cera. ¿Qué soy?",["Una vela","Una linterna","Una estrella"],0),
 make("riddle","chocolate","Un dulce secreto","Nací del cacao, puedo ser blanco, con leche u oscuro, y me derrito con el calor. ¿Qué soy?",["Un helado","El chocolate","Una galleta"],1),
 // Trivia y recuerdos: los datos de pareja son ejemplos explícitos.
 make("quiz","dulce","Mi dulce favorito","¿Cuál es el dulce que más me gusta?",["Chocolate","Gomitas","Brownie","Helado"],0,10,true),
 make("quiz","comida","¿Qué se me antoja?","Si podemos elegir cualquier comida, ¿cuál prefiero?",["Pizza","Hamburguesa","Sushi","Pasta"],0,10,true),
 make("quiz","pelicula","Una peli para dos","¿Qué tipo de películas disfruto más?",["Comedia","Romance","Aventura","Terror"],1,10,true),
 make("quiz","plan","Mi plan ideal","¿Qué plan elegiría para una tarde juntos?",["Un café","Paseo al atardecer","Película en casa","Ir a cenar"],1,10,true),
 make("quiz","color","Mi color favorito","¿Qué color elegiría para un detalle?",["Azul","Rosa","Verde","Negro"],1,10,true),
 make("quiz","bebida","Una pausa contigo","¿Cuál es mi bebida favorita?",["Café","Té","Jugo","Chocolate caliente"],0,10,true),
 make("quiz","regalo","Lo que más me emociona","¿Qué detalle me hace más ilusión?",["Una carta","Flores","Una foto juntos","Un dulce"],0,10,true),
 make("quiz","fecha-29","Nuestro número especial","¿Qué día del mes celebramos nuestro aniversario?",["14","21","29","30"],2,10),
 make("memory","primera-cita","Nuestra primera cita","¿Dónde fue nuestra primera cita?",["Un café","Un parque","Un restaurante"],0,15,true),
 make("memory","primer-regalo","El primer detalle","¿Qué fue lo primero que nos regalamos?",["Una carta","Un dulce","Flores","Un peluche"],0,15,true),
 make("memory","primer-viaje","Nuestro primer paseo","¿Qué tipo de lugar visitamos juntos por primera vez?",["Un parque","Un mirador","Un pueblo","Un centro comercial"],1,15,true),
 make("memory","primer-mensaje","Aquel primer hola","¿Por dónde empezamos a hablar?",["WhatsApp","Instagram","En persona","Otra aplicación"],0,15,true),
 make("memory","primera-foto","Una foto especial","¿Dónde nos tomamos nuestra primera foto juntos?",["En una salida","En casa","En un parque","En un evento"],0,15,true),
 make("memory","cancion","Nuestra canción","¿Cuál de estas canciones nos recuerda un momento especial?",["Canción A","Canción B","Canción C"],0,15,true),
 make("memory","momento-feliz","Un día inolvidable","¿Qué hicimos en aquel día que siempre recordamos?",["Una cena","Un paseo","Una tarde de cine","Una sorpresa"],0,15,true),
 // Ruletas y cajas no tienen respuestas correctas. Cada resultado otorga puntos fijos.
 make("wheel","cita","Que decida el destino","Gira para descubrir una idea de cita.",["Helado juntos","Noche de películas","Paseo al atardecer","Cena especial"],0,10),
 make("wheel","antojo","Ruleta de antojitos","Gira y descubre un antojo para conversar y compartir.",["Un chocolate","Un helado","Palomitas","Un brownie","Una pizza"],0,10),
 make("wheel","fin-de-semana","Nuestro fin de semana","Elige al azar una idea para nuestro próximo fin de semana.",["Picnic","Cocinar juntos","Ruta de cafés","Paseo al aire libre"],0,10),
 make("wheel","casa","Una cita en casa","Deja que la ruleta proponga una noche tranquila.",["Película y snacks","Juego de mesa","Cocinar algo nuevo","Leer cartas juntos"],0,10),
 make("wheel","29","Ruleta del día 29","Una pequeña idea para celebrar nuestro próximo aniversario.",["Carta romántica","Foto juntos","Cena","Postre especial","Paseo"],0,15),
 make("wheel","mimos","Ruleta de mimos","Descubre un gesto de cariño para cuando estemos juntos, si ambos queremos.",["Un abrazo","Una nota bonita","Una conversación tranquila","Una foto juntos"],0,10),
 make("box","mimos-box","Una cajita para ti","Elige una caja y descubre una idea sorpresa.",["Un abrazo largo","Tu película favorita","Una tarde juntos"],0,10),
 make("box","dulces-box","La caja de los antojos","Cada caja esconde una idea dulce.",["Chocolate","Brownie","Helado","Galletas"],0,10),
 make("box","citas-box","Citas escondidas","Abre una cajita para descubrir un plan.",["Un café","Una cena","Un paseo","Una tarde de cine"],0,10),
 make("box","mensajes-box","Palabras escondidas","Elige una caja y recibe un mensaje cariñoso.",["Gracias por estar conmigo.","Me encanta compartir mis días contigo.","Que hoy tengas un día precioso.","Nuestra historia sigue creciendo."],0,10),
 make("box","aniversario-box","El tesoro del día 29","Abre una caja y descubre una idea para celebrar.",["Una carta","Un postre","Un recuerdo en fotos","Un plan sorpresa"],0,15),
 make("box","relax-box","Un descanso para ti","Elige una pequeña idea para desconectar.",["Una tarde tranquila","Una película favorita","Un café sin prisas","Un paseo corto"],0,10)
];
export type RewardTemplate={id:string;title:string;description:string;category:Category;cost:number};
export const rewardTemplates:RewardTemplate[]=[
 {id:"chocolate",title:"Un chocolate",description:"Un detalle dulce para alegrar tu día.",category:"antojo",cost:10},
 {id:"helado",title:"Un helado juntos",description:"Elegimos juntos nuestros sabores.",category:"antojo",cost:15},
 {id:"pizza",title:"Una pizza para dos",description:"Una cena relajada con nuestra pizza favorita.",category:"antojo",cost:30},
 {id:"cine",title:"Noche de películas",description:"Película, palomitas y una noche juntos.",category:"plan",cost:25},
 {id:"cafe",title:"Una cita de café",description:"Un café y conversación sin prisas.",category:"plan",cost:25},
 {id:"carta",title:"Una carta sorpresa",description:"Un mensaje preparado con todo mi cariño.",category:"detalle",cost:10},
 {id:"recuerdo",title:"Una foto para el álbum",description:"Creamos un nuevo recuerdo juntos.",category:"detalle",cost:15},
 {id:"cena",title:"Una cena especial",description:"Elegimos un lugar y acordamos cuándo ir.",category:"plan",cost:50}
];
export function isChoiceGame(kind:GameKind){return kind!=="wheel"&&kind!=="box";}
export function templateText(t:GameTemplate){return [t.title,t.prompt,"Opciones:",...t.options.map((o,i)=>isChoiceGame(t.kind)?(i+1)+". "+o:"- "+o),...(isChoiceGame(t.kind)?["Respuesta correcta (revisar si es personal): "+t.options[t.correct_index]]:[]),"Corazones: "+t.points,"Intentos: "+t.max_attempts,...(t.personalize?["Personaliza las opciones y la respuesta antes de publicar."]:[])].join("\n");}
