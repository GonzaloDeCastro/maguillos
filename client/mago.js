// La "mente" del mago: tu mago es un personaje con voz propia. Habla solo de vez en cuando y responde lo que le preguntes.
// ArcMind.answer(texto, ctx) -> respuesta · ArcMind.intro(ctx) · ArcMind.TIPS / GEN / ARENA (consejos espontaneos)
// ctx = { y: S.you, mode, z, tgt: info del enemigo apuntado | null, nearby: [...], D: ArcData }
(function () {
  "use strict";
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const OPEN = {
    fuego: ["¡Escuchá!", "¡Mirá!", "Vamos, vamos…", "¡Ja!"], hielo: ["Con calma.", "Analicemos.", "Mmm.", "Pensémoslo."],
    oscuridad: ["Heh…", "Interesante…", "Escuchá bien…", "Te lo susurro:"], luz: ["Con gusto.", "Claro, amigo.", "Te cuento:", "Mirá:"],
    druida: ["La naturaleza me dice…", "Respirá hondo.", "Mmm, fijate:", "Te explico:"],
    tormenta: ["¡Rápido!", "Se siente en el aire…", "Ojo con esto:", "¡Chispas!"]
  };
  const say = (school, text, chance) => (Math.random() < (chance === undefined ? 0.55 : chance) ? pick(OPEN[school] || [""]) + " " : "") + text;
  const sp = (y, i) => (y.sp && y.sp[i] ? y.sp[i].n : "mi poder " + (i + 1));

  // ---------- consejos espontaneos (el mago habla en primera persona) ----------
  const TIPS = {
    fuego: ["Soy frágil, así que prefiero lanzar llamaradas y retroceder mientras el enemigo se quema.", "La Nova ígnea es para cuando me rodean; no la gastes contra uno solo.", "Si un mago de hielo del grupo frena al enemigo, mi golpe provoca un Choque térmico.", "El Meteoro tarda en caer: apuntalo un poco adelante de un enemigo que camina hacia nosotros.", "Activá mi Armadura de brasas ANTES de pelear: absorbe daño y, desde el rango 3, quema a los que se acercan.", "Mi fuego casi no daña a los elementales de fuego, pero destroza a los de hielo y a los espíritus de raíz.", "Cuidá mi maná: la bola de fuego es barata, el meteoro no."],
    hielo: ["Primero ralentizo con la Lanza de hielo y después nos alejamos: un enemigo lento no nos alcanza.", "La Prisión de hielo inmoviliza: usala para escapar o para pelear de a uno.", "Pongamos la Escarcha en el camino por donde vienen: frena a varios a la vez.", "La Barrera helada se usa antes de quedar casi muerto, no después.", "En grupo con un mago de fuego: yo freno o congelo y su golpe provoca un Choque térmico.", "Los elementales de fuego sufren muchísimo con mi hielo; los de hielo ni lo sienten."],
    oscuridad: ["Mi Hoz de sombras me devuelve vida: peleo mejor de cerca que huyendo.", "Si hay un mago de luz en el grupo, maldigo primero y su golpe provoca un Eclipse.", "Lanzo la Maldición antes de los golpes fuertes: así el enemigo recibe más daño de todos.", "Levantar muertos necesita cadáveres: primero matamos, después convoco. Mi esbirro distrae mientras lanzo.", "Drenar almas rinde cuando nos rodean varios: me cura según el daño.", "Las sombras resisten mi magia: que peleen mi esbirro y un aliado de luz."],
    luz: ["Prefiero curar antes de estar al límite: Curación sobre mí o sobre un aliado cercano.", "Si un mago oscuro del grupo maldice, mi golpe provoca un Eclipse que daña y nos cura.", "El Destello aturde a todos alrededor: nos da un respiro cuando nos rodean.", "En grupo soy lo más valioso: cuidá mi maná para curar y revivir.", "Las sombras sufren muchísimo mi luz: dejame el trabajo contra ellas.", "La Resurrección revive caídos: me conviene quedarme cerca del grupo."],
    druida: ["Raíces y Látigo de espinas: inmovilizo y enveneno, gano por desgaste.", "En forma animal soy rápido y resistente, pero no puedo lanzar hechizos mientras tanto.", "Mi Regeneración rinde más antes de pelear que en medio del combate.", "Los espíritus de raíz resisten mi magia: mejor que los queme un aliado de fuego.", "Con los rangos altos, mi Regeneración también cura a los aliados.", "Si estamos en grupo con un mago de Tormenta, atrapo con Raíces y él remata: Sobrecarga."],
    tormenta: ["Pego y me muevo: Chispa a distancia y Paso del rayo si se acercan demasiado.", "La Onda de trueno empuja a los que nos rodean y nos da aire.", "El Relámpago tarda un instante: apuntalo donde van a estar.", "Si un druida del grupo atrapa con Raíces, mi golpe provoca una Sobrecarga que salta a los cercanos.", "Soy rápido pero frágil: no me dejes quieto en el medio."]
  };
  const GEN = ["Fijate en el nivel de cada monstruo: verde es fácil, amarillo parejo, naranja difícil y rojo con calavera es peligroso.", "Si pasás el mouse sobre un monstruo te digo cuántos golpes necesito para matarlo y cuántos aguanto.", "Pasá el mouse sobre mis poderes para ver qué hacen y a qué nivel mejoran.", "Los objetos raros y épicos dan más estadísticas: abrí la mochila con I.", "En la base nadie puede atacarnos: volvamos a recuperarnos cuando esté mal.", "La mazmorra necesita un grupo de al menos dos magos: armalo con G.", "No peleemos contra varios monstruos a la vez: atraigamos de a uno.", "Si querés saber qué pienso, apretá T y preguntame."];
  const ARENA = ["Moverme es mi mejor defensa: no me dejes quieto lanzando hechizos.", "Cuidá mi maná: sin él soy un blanco fácil.", "Elijamos un solo rival y terminémoslo antes de pasar al siguiente.", "Los magos con poca vida suelen huir: rematá con mi hechizo más rápido."];

  const BIO = {
    fuego: "Crecí entre forjas y volcanes. Soy impulsivo y siento que cada problema se resuelve con una buena explosión… aunque sé que debo cuidar mi vida.",
    hielo: "Vengo de las cumbres heladas. Me gusta pensar antes de actuar: controlar la distancia y el ritmo del combate es mi forma de ganar.",
    oscuridad: "Estudié lo que otros temen. No soy malvado, solo práctico: la muerte también puede servir de aliada. Y sí, me divierte que me subestimen.",
    luz: "Serví en un templo antes de salir a viajar. Quiero proteger a quienes me rodean; sanar y revivir es mi razón de ser.",
    druida: "Aprendí de los bosques: todo vuelve a empezar. Prefiero el desgaste y la paciencia; si hace falta, me convierto en bestia.",
    tormenta: "Nací en una torre donde caían todos los rayos. Aprendí a no quedarme quieto: golpeo, salto y vuelvo a golpear."
  };
  const COMBO = {
    fuego: "Abro con Llamarada para quemar, uso Nova ígnea si nos rodean y suelto el Meteoro (carga 1,3 s: quedo quieto) cuando el enemigo está frenado o lejos. La Armadura de brasas va antes de pelear.",
    hielo: "Lanza de hielo para ralentizar, Prisión de hielo para frenar al más peligroso, Escarcha (carga 1 s) en el camino de varios y Barrera helada cuando baja mi vida.",
    oscuridad: "Maldición primero, Hoz de sombras para recuperar vida, levanto mi esbirro de un caído y uso Drenar almas (carga 1 s) cuando estoy rodeado.",
    luz: "Rayo sagrado para dañar, Curación a tiempo, Destello para aturdir cuando nos rodean y Resurrección (carga 1,5 s) para levantar compañeros caídos.",
    druida: "Raíces para inmovilizar, Látigo de espinas para envenenar de lejos, Regeneración antes de pelear y Forma animal (carga 0,9 s) para combatir cuerpo a cuerpo.",
    tormenta: "Chispa para castigar de lejos, Onda de trueno cuando nos rodean, Relámpago (carga 0,8 s) sobre el más peligroso y Paso del rayo para escapar o entrar."
  };
  const MOBTIP = {
    escorpion: "Pinzas y aguijón: no lo dejemos acercarse. El hielo lo frena mucho.", arana_arena: "Rápida como todas las arañas: inmovilizala.", momia: "Lenta y dura: el fuego prende las vendas.", murcielago: "Rapidísimo y frágil: pegale antes de que llegue.", golem: "Una pared de piedra: mantené distancia, la naturaleza lo resquebraja.",
    fantasma: "La luz lo deshace; la oscuridad casi no le hace nada.", lobo_sombrio: "Veloz y feroz: frenalo y no corramos en línea recta.", liche: "Hechicero muerto: muy peligroso, la luz es la clave.", slime_lava: "Quema al tocarlo: el hielo lo apaga.", golem_magma: "Enorme y ardiente: solo con hielo y mucha distancia.",
    dragon: "Un dragón de verdad: en grupo y con la vida llena. El hielo lo debilita.", ojo: "No deja de mirarnos… la luz lo castiga.", caballero_abismal: "El guerrero más duro que vimos: de a uno y con luz.", dragon_vacio: "El más poderoso de todos. Ni un error.",
    lobo_nieve: "Rápido como cualquier lobo y aguanta el frío: el fuego lo castiga.", yeti: "Enorme y lento: mantené distancia. El fuego lo derrite.", slime_toxico: "Lento y blando para su nivel: buena presa en el pantano.", arana_pantano: "Muy rápida: inmovilizala o frenala, y quemala.",
    slime: "Es blando y lento: ideal para practicar.", lobo: "Es rápido y muerde fuerte: ralentizalo o inmovilizalo y no corramos en línea recta.",
    esqueleto: "Pega parejo y aguanta bastante: peleémoslo a distancia, sin dejar que se acerque.",
    fuegoel: "Se quema con el hielo; con fuego casi no se le hace nada.", hieloel: "Se derrite con el fuego; el hielo ni lo siente.", sombra: "La luz la destroza; la oscuridad apenas la toca.", raiz: "El fuego la quema; la naturaleza casi no le hace daño.",
    zombi: "Es lento pero aguanta: retrocedamos mientras lanzo. La luz y el fuego lo queman.", arana: "Es rápida y no podemos escapar corriendo: inmovilizala o frenala, y el fuego la quema.",
    gargola: "Pega fuerte y resiste el fuego; la naturaleza sí le hace daño.", ogro: "Es lento pero un solo golpe duele mucho: mantené distancia y castigalo mientras se acerca.",
    caballero: "Armadura pesada y mucha vida: la luz lo debilita, pero no lo enfrentemos sin maná lleno.", boss: "Lanza proyectiles en abanico y marca zonas en el suelo: movámonos siempre y repartamos el daño en grupo."
  };

  // ---------- respuestas ----------
  function estado(c) {
    const y = c.y, hp = y.hp / y.maxhp, mp = y.mp / y.maxmp, s = y.school; let t;
    if (y.dead) return "…estoy caído. Necesito que me revivan o que volvamos a la base.";
    t = hp > 0.85 ? "Me siento entero" : hp > 0.55 ? "Estoy bien, aunque con algunos rasguños" : hp > 0.3 ? "Estoy herido, no me exijas demasiado" : "¡Estoy muy mal, casi no aguanto otro golpe!";
    t += " (" + y.hp + "/" + y.maxhp + " de vida). ";
    t += mp > 0.6 ? "De maná ando sobrado." : mp > 0.25 ? "Me queda un poco de maná." : "Casi sin maná: necesito descansar un momento.";
    if (hp < 0.35) t += " Te pido que nos alejemos y usemos " + sp(y, s === "luz" ? 1 : s === "druida" ? 2 : s === "fuego" ? 3 : s === "hielo" ? 3 : s === "tormenta" ? 3 : 0) + " o volvamos a la base.";
    return say(s, t);
  }
  const score = it => { let v = 0; const st = ArcData.itemStats(it); for (const k in st) v += st[k] * ({ pow: 2.2, hp: 0.25, mp: 0.25, def: 1.6, spd: 1 }[k] || 1); return v; };
  function betterItem(y) { let best = null; for (const it of y.inv || []) { const cur = (y.equip || {})[it.slot], gain = score(it) - (cur ? score(cur) : 0); if (gain > 0 && (!best || gain > best.gain)) best = { it, gain, cur }; } return best; }
  function lugar(c) {
    const y = c.y, D = c.D, s = y.school;
    if (c.mode !== "coop") return say(s, "Estamos en una arena: acá todo es pelea. Moverme sin parar y elegir un solo rival es lo mejor que podemos hacer.");
    if (c.z === 1) return say(s, "La mazmorra es peligrosa: cada elemental tiene una debilidad y el Archimago corrupto lanza hechizos en abanico. Sigamos al grupo y cuidemos el maná.");
    if (c.z >= 5) { const Z = c.D.ZONES[c.z]; return say(s, "Estamos en " + Z.name + ", zona de nivel " + Z.lv.replace("-", " a ") + ". " + (y.lvl < +Z.lv.split("-")[0] ? "Todavía nos queda grande: con la V abrimos el mapa y volvemos a algo más tranquilo." : "Avancemos hacia el este de a poco, que ahí están los más duros.")); }
    if (c.z === 3) return say(s, "Las Cumbres Heladas: lobos, elementales de hielo y yetis. El fuego manda acá; los más duros están al este.");
    if (c.z === 4) return say(s, "El Pantano Sombrío: slimes tóxicos cerca de la entrada, arañas y zombis más al este. El agua estancada nos corta el paso, no nos dejemos arrinconar.");
    if (c.z === 2) return say(s, y.lvl < 10 ? "Estas Tierras Malditas me dan escalofríos… con mi nivel conviene quedarnos cerca de la entrada, al oeste, y pelear de a uno." : "Tierras Malditas: monstruos duros pero mucha experiencia. Zombis y arañas primero; gárgolas, ogros y caballeros más al este.");
    return say(s, y.inBase ? "Estamos a salvo en la base: nadie puede atacarnos acá. Es buen lugar para descansar y ordenar la mochila." : y.lvl < 8 ? "Estamos en las tierras de afuera. Con mi nivel nos conviene cazar cerca de la base; más lejos hay esqueletos más duros." : "Este mundo ya nos queda chico: la puerta del extremo este del camino lleva a las Tierras Malditas, donde está la experiencia de verdad.");
  }
  function plan(c) {
    const y = c.y, s = y.school, hp = y.hp / y.maxhp, mp = y.mp / y.maxmp, out = [];
    if (y.dead) return "Primero necesito que me revivas: elegí revivir en casa o esperá a un mago de luz.";
    if (hp < 0.35) out.push("Antes que nada: estoy muy herido. Alejémonos y " + (s === "tormenta" ? "escapemos con " : "curémonos con ") + sp(y, s === "luz" ? 1 : s === "druida" ? 2 : 3) + ", o volvamos a la base.");
    else if (mp < 0.2) out.push("Estoy casi sin maná: descansemos unos segundos antes de seguir.");
    else if (c.mode !== "coop") out.push("En la arena: no me quedes quieto, elegí un rival y terminalo antes de pasar al siguiente.");
    else if (c.z === 1) out.push("Sigamos al grupo, cuidemos el maná y miremos las debilidades de cada elemental.");
    else if (c.z >= 3) out.push("Peleemos cerca de la entrada y avancemos hacia el este de a poco. Si nos rodean, retrocedamos hacia un claro.");
    else if (c.z === 2) out.push(y.lvl < 10 ? "Es demasiado para mí por ahora. Cacemos solo zombis y arañas cerca de la entrada, o volvamos y subamos un poco más." : y.lvl < 14 ? "Cacemos zombis, arañas y gárgolas: dan buena experiencia. Con los ogros, de a uno y a distancia." : "Ya podemos con ogros y caballeros malditos: son los que más experiencia dan. Siempre de a uno.");
    else if (y.lvl >= c.D.MAXLVL) out.push("Ya estamos al máximo. Probemos las arenas: todos contra todos o clan contra clan.");
    else if (y.lvl >= 17) out.push("Con la V abrimos el mapa: el Volcán y el Abismo son lo que nos queda para llegar a 30.");
    else if (y.lvl >= 8) out.push("Yo diría que vayamos a las Tierras Malditas, por la puerta del extremo este del camino. Mejor si vamos junto a los otros magos.");
    else if (y.lvl >= 5) out.push("Ya podemos con los esqueletos del este. Dan mucha más experiencia que los slimes.");
    else if (y.lvl >= 3) out.push("Cacemos lobos cerca de la base; ya nos ganan menos.");
    else out.push("Empecemos con los slimes cerca de la base: son lentos y dan lo justo para subir los primeros niveles.");
    const bi = betterItem(y); if (bi) out.push("Ah, y en la mochila tenés «" + bi.it.name + "»: me serviría más que lo que llevo puesto. Equipámelo.");
    let up = null; for (let i = 0; i < 4; i++) { const n = c.D.spellFor(s, i, y.lvl, y.sub).nl; if (n && (!up || n < up.n)) up = { n, name: sp(y, i) }; }
    if (up) out.push("Además, a nivel " + up.n + " mejora " + up.name + ".");
    return say(s, out.join(" "));
  }
  function monstruo(c) {
    const t = c.tgt, s = c.y.school; if (!t) return say(s, "No veo ningún enemigo cerca. Pasá el mouse sobre uno y te digo qué opino.");
    const md = t.md, d = md.lvl - c.y.lvl; let r = md.n + " de nivel " + md.lvl + ": " + (d <= -5 ? "es trivial para mí." : d <= -2 ? "es fácil, tranquilo." : d <= 1 ? "está parejo; con cuidado lo vencemos." : d <= 3 ? "es difícil, sin errores ni distracciones." : "es MUCHO más fuerte que yo; mejor evitarlo por ahora.") + " ";
    if (t.per > 0) r += "Con mi hechizo principal lo derribo en unos " + t.hitsKill + " golpe" + (t.hitsKill === 1 ? "" : "s") + (t.hit > 0 ? ", y él me liquida en " + t.hitsDie + "." : ".") + " ";
    if (t.mult > 1) r += "¡Mi escuela le duele muchísimo! "; else if (t.mult < 1) r += "Mi escuela casi no le hace nada: conviene que lo ataque otro. ";
    r += MOBTIP[t.m.type] || ""; return say(s, r.trim());
  }
  function poderes(c) {
    const y = c.y, s = y.school, list = (y.sp || []).map((p, i) => (i + 1) + ") " + p.n + " (rango " + p.rank + "/4)").join(" · ");
    return say(s, "Mis poderes: " + list + ". " + COMBO[s] + " Si pasás el mouse sobre cada uno te explico qué hace.");
  }
  function progreso(c) {
    const y = c.y, s = y.school; if (c.mode !== "coop") return say(s, "En las arenas ya tengo todos mis poderes al máximo, no se sube de nivel acá.");
    if (y.lvl >= c.D.MAXLVL) return say(s, "Estoy en el nivel máximo (30). ¡Tengo todos mis poderes mejorados!");
    let up = null; for (let i = 0; i < 4; i++) { const n = c.D.spellFor(s, i, y.lvl, y.sub).nl; if (n && (!up || n < up.n)) up = { n, name: sp(y, i) }; }
    return say(s, "Soy nivel " + y.lvl + " y me falta " + Math.max(0, y.need - y.xp) + " de experiencia para el " + (y.lvl + 1) + "." + (up ? " A nivel " + up.n + " mejora " + up.name + "." : "") + (y.lvl < 8 ? " Con los esqueletos subimos más rápido." : " Las Tierras Malditas dan la experiencia más grande."));
  }
  function objetos(c) {
    const y = c.y, s = y.school, bi = betterItem(y);
    return say(s, "Llevo " + Object.keys(y.equip || {}).length + " de 4 objetos puestos y tengo " + (y.inv || []).length + " en la mochila. " + (bi ? "«" + bi.it.name + "» sería una mejora: equipámelo." : "Por ahora nada de la mochila me mejora.") + " Los colores de mis objetos siempre serán los de mi escuela, para que de lejos se sepa quién soy. El oro todavía no sé en qué gastarlo… " + y.gold + " monedas guardadas.");
  }
  function grupo(c) {
    const s = c.y.school, nb = c.nearby || []; if (c.mode !== "coop") return say(s, "En la arena cada uno pelea por sí mismo (o por su clan).");
    return say(s, nb.length ? "Tengo cerca a " + nb.slice(0, 3).map(n => n.name).join(", ") + ". Con G armás un grupo; para la mazmorra alcanza con que seamos 2." : "No veo magos cerca. Con otros magos cazamos más seguros; los de la base esperan que los inviten con G.");
  }
  function sobre(c) { return c.y.name + " es mi nombre. " + BIO[c.y.school] + " Vos me guiás con el mouse y el teclado, pero lo que pienso lo pienso yo: pedime consejo cuando quieras."; }
  function saludo(c) { return say(c.y.school, pick(["¡Hola! Acá estoy, listo para lo que decidas.", "Te escucho. ¿Qué necesitás?", "Hola, guía. Decime qué hacemos."]), 0.3); }

  const INTENTS = [
    [/\b(gracias|chau|adios|hasta luego|nos vemos)\b/, c => say(c.y.school, pick(["De nada, para eso estoy.", "Cuando quieras volvemos a hablar.", "¡Hasta luego, guía!"]), 0.3)],
    [/(quien sos|quien eres|como te llamas|tu nombre|contame de vos|de vos|tu historia|que sos)/, sobre],
    [/(monstruo|bicho|enemigo|criatura|ese |esa |eso |matar|pelear|derrotar|ganar|golpes|jefe)/, monstruo],
    [/(poder|hechizo|magia|habilidad|conjuro|spell|tecla|carga|combo)/, poderes],
    [/(como estas|como te sentis|como andas|como te encontras|vida|salud|mana|herid|cansad)/, estado],
    [/(donde|lugar|zona|mapa|tierras|mazmorra|portal|base|aca |aqui|ir a)/, lugar],
    [/(nivel|experiencia|xp|subir|progres|mejorar)/, progreso],
    [/(item|objeto|equipo|armadura|tunica|sombrero|baculo|anillo|mochila|oro|dinero|color)/, objetos],
    [/(grupo|compan|amigo|bots?|otros magos|aliad)/, grupo],
    [/(suger|aconsej|consej|que hago|que hacemos|recomend|que te parece|que opinas|que pensas|que hacer|ayuda|estrategia|plan)/, plan],
    [/\b(hola|buenas|hey|que tal)\b/, saludo]
  ];
  function answer(text, c) {
    const q = norm(text);
    for (const [re, fn] of INTENTS) if (re.test(q)) return fn(c);
    return say(c.y.school, "No estoy seguro de entenderte, pero puedo contarte cómo me siento, qué opino del enemigo que apuntás, de mis poderes, del lugar donde estamos o qué sugiero hacer.", 0.3);
  }
  function intro(c) {
    const s = c.y.school; return pick([
      "Hola, soy " + c.y.name + ". Vos me guiás, pero pensar lo pienso yo: apretá T cuando quieras hablar conmigo.",
      "Estoy listo. Me llamo " + c.y.name + " y voy a avisarte lo que se me ocurra; si querés mi opinión, apretá T.",
    ]) + (s === "fuego" ? " ¡Y vamos a quemar algo!" : "");
  }
  window.ArcMind = { answer, intro, TIPS, GEN, ARENA, MOBTIP, OPEN, BIO, COMBO };
})();
