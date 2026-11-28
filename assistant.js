/* ===== Asistente de estática (funciona sin internet y sin IA) =====
   Responde con un glosario propio, el contenido de la página y el banco de ejercicios.
   También hace cálculos rápidos y explica la parte de la página que señales. */
(() => {
  'use strict';
  if (window.__asst) return;
  window.__asst = true;

  /* ---------- utilidades de texto ---------- */
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[_·]/g, ' ');
  const STOP = new Set('a al ante bajo con contra de del desde donde durante el la las lo los en entre es esta este esto hacia hasta para por que se sin sobre un una unos unas y o u e ni mas pero como cual cuales cuando cuanto me mi mis te tu tus su sus le les nos yo es son ser fue hay tiene tienen hace explica explicame dime dame quiero saber significa significado definicion define que es puedes podrias ayuda ayudame favor sobre acerca tema'.split(' '));
  const stem = w => {
    if (w.length <= 4) return w;
    return w.replace(/(aciones|acion|amente|mente|idades|idad|ciones|cion|es|s)$/, '') || w;
  };
  const toks = s => norm(s).split(/[^a-z0-9ñ]+/).filter(w => w && !STOP.has(w) && (w.length > 1 || /\d/.test(w))).map(stem);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const num = s => parseFloat(String(s).replace(',', '.'));
  const fmt = (v, d = 2) => {
    const r = Math.round(v * 10 ** d) / 10 ** d;
    return String(r).replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009');
  };
  const PAGE = /ejercicios\.html/.test(location.pathname) ? 'ej' : /material\.html/.test(location.pathname) ? 'mat' : 'idx';
  const VER = (document.querySelector('script[src*="assistant.js?v="]') || { src: '' }).src.split('?v=')[1] || '';
  const Q = VER ? '?v=' + VER : '';
  const modLink = m => (PAGE === 'idx' ? '#' : './' + Q + '#') + m;

  /* ---------- glosario ---------- */
  const MOD = { m1: 'Las bases', m2: 'Vectores', m3: 'Equilibrio de una partícula', m4: 'Diagrama de cuerpo libre', m5: 'Momento de una fuerza', m6: 'Cuerpo rígido', m7: 'Cargas distribuidas', m8: 'Fricción', m9: 'Armaduras', m10: 'Momento de inercia' };
  const TEMA_MOD = { vec: 'm2', par: 'm3', mom: 'm5', rig: 'm6', dis: 'm7', fri: 'm8', arm: 'm9', ine: 'm10' };
  const MOD_TEMA = { m1: 'vec', m2: 'vec', m3: 'par', m4: 'rig', m5: 'mom', m6: 'rig', m7: 'dis', m8: 'fri', m9: 'arm', m10: 'ine' };
  const G = [
    { t: 'Estática', k: 'estatica', m: 'm1', d: 'Parte de la mecánica que estudia cuerpos que no aceleran: están quietos o se mueven a velocidad constante. Por eso la suma de fuerzas (y de momentos) es cero.', f: '\\(\\Sigma \\vec F = 0\\qquad \\Sigma M = 0\\)' },
    { t: 'Fuerza', k: 'fuerza fuerzas empuje jalon', m: 'm1', d: 'Un empuje o un jalón. Es un vector: tiene magnitud, dirección y sentido, y actúa a lo largo de una línea de acción. Se mide en newtons (N).' },
    { t: 'Vector', k: 'vector vectores vectorial', m: 'm2', d: 'Cantidad con magnitud, dirección y sentido. Las fuerzas son vectores, así que se suman por componentes y no como números sueltos.' },
    { t: 'Línea de acción', k: 'linea accion', m: 'm1', d: 'La recta infinita por la que actúa una fuerza. Mover una fuerza a lo largo de su línea de acción no cambia su efecto sobre un cuerpo rígido.' },
    { t: 'Peso', k: 'peso pesa gravedad', m: 'm1', d: 'Fuerza con la que la Tierra atrae un cuerpo. Apunta hacia abajo y actúa en el centro de gravedad. No confundas masa (kg) con peso (N).', f: '\\(W = m\\,g,\\quad g = 9.81\\ \\text{m/s}^2\\)' },
    { t: 'Masa', k: 'masa kilogramo kg', m: 'm1', d: 'Cantidad de materia, en kilogramos. No es una fuerza: para usarla en las ecuaciones conviértela en peso con W = m·g.' },
    { t: 'Newton', k: 'newton newtons kn kilonewton unidad unidades', m: 'm1', d: 'Unidad de fuerza. 1 N = 1 kg·m/s². 1 kN = 1000 N.' },
    { t: 'Componentes de una fuerza', k: 'componente componentes descomponer descomposicion fx fy proyeccion', m: 'm2', d: 'Las "sombras" de la fuerza sobre los ejes. Si el ángulo θ se mide desde el eje x, el coseno va con Fx. Si se mide desde el eje y, el coseno va con Fy. El signo depende del cuadrante.', f: '\\(F_x = F\\cos\\theta\\qquad F_y = F\\operatorname{sen}\\theta\\)', p: ['Dibuja la fuerza y los ejes x e y.', 'Mira desde qué eje se mide el ángulo: el coseno va "pegado" a ese eje.', 'Calcula los valores con el ángulo agudo.', 'Pon el signo según hacia dónde apunta la flecha.'] },
    { t: 'Resultante', k: 'resultante suma fuerzas sumar', m: 'm2', d: 'La única fuerza que produce el mismo efecto que varias fuerzas juntas. Se obtiene sumando componentes.', f: '\\(R = \\sqrt{(\\Sigma F_x)^2 + (\\Sigma F_y)^2}\\qquad \\theta = \\tan^{-1}\\dfrac{\\Sigma F_y}{\\Sigma F_x}\\)', p: ['Descompón cada fuerza en Fx y Fy con su signo.', 'Suma todas las Fx y todas las Fy.', 'Calcula la magnitud con Pitágoras.', 'Calcula el ángulo y revisa el cuadrante.'] },
    { t: 'Cuadrante', k: 'cuadrante cuadrantes signo signos', m: 'm2', d: 'Cada una de las cuatro zonas que forman los ejes. Derecha y arriba son positivos; izquierda y abajo, negativos. Calcula con el ángulo agudo y luego pon el signo.' },
    { t: 'Partícula', k: 'particula punto concurrente concurrentes', m: 'm3', d: 'Un cuerpo en el que todas las fuerzas pasan por un mismo punto, así que no puede girar. Solo se usan ΣFx = 0 y ΣFy = 0.', f: '\\(\\Sigma F_x = 0\\qquad \\Sigma F_y = 0\\)', p: ['Elige el punto donde se juntan las fuerzas (un nudo o anillo).', 'Dibuja su DCL con todas las fuerzas.', 'Descompón cada fuerza en x e y.', 'Plantea ΣFx = 0 y ΣFy = 0 y resuelve las dos incógnitas.'] },
    { t: 'Equilibrio', k: 'equilibrio quieto reposo', m: 'm3', d: 'Estado en el que el cuerpo no acelera. Para una partícula, ΣF = 0. Para un cuerpo rígido, además ΣM = 0.', f: '\\(\\Sigma F_x = 0,\\ \\Sigma F_y = 0,\\ \\Sigma M = 0\\)' },
    { t: 'Tensión de un cable', k: 'tension cable cables cuerda soga', m: 'm3', d: 'Fuerza que ejerce un cable. Siempre jala, nunca empuja, y va a lo largo del cable. Si te sale negativa, hay un error en el DCL o en la geometría.' },
    { t: 'Resorte', k: 'resorte muelle rigidez elastico', m: 'm3', d: 'Ejerce una fuerza proporcional a lo que se estira o comprime. k es la rigidez (N/m) y s el alargamiento en metros.', f: '\\(F = k\\,s\\)' },
    { t: 'Diagrama de cuerpo libre (DCL)', k: 'dcl diagrama cuerpo libre aislar', m: 'm4', d: 'Dibujo del cuerpo solo, sin apoyos ni piso, con todas las fuerzas que actúan sobre él: cargas, peso y reacciones. Es el paso más importante para resolver un problema de estática.', p: ['Aísla el cuerpo: dibújalo solo.', 'Pon los ejes x e y.', 'Dibuja las cargas: fuerzas, peso, cargas distribuidas (como resultante) y pares.', 'Cambia cada apoyo por sus reacciones (supón el sentido si no lo sabes).', 'Acota distancias y ángulos.', 'Cuenta incógnitas: en 2D, máximo 3 por cuerpo.'] },
    { t: 'Reacción', k: 'reaccion reacciones', m: 'm4', d: 'Fuerza (o momento) que un apoyo ejerce sobre el cuerpo para impedir que se mueva. Si al resolver sale negativa, solo significa que su sentido real es el contrario al que supusiste.' },
    { t: 'Apoyo', k: 'apoyo apoyos soporte soportes vinculo', m: 'm4', d: 'Lo que sostiene un cuerpo. Cada tipo impide ciertos movimientos y por eso da ciertas reacciones: rodillo 1, pasador 2, empotramiento 3, cable 1.' },
    { t: 'Rodillo', k: 'rodillo rodillos superficie lisa patin', m: 'm4', d: 'Apoyo que solo impide el movimiento perpendicular a la superficie. Da 1 reacción, perpendicular a la superficie.' },
    { t: 'Pasador', k: 'pasador articulacion bisagra perno articulado', m: 'm4', d: 'Apoyo que impide desplazarse en x y en y, pero deja girar. Da 2 reacciones: Rx y Ry.' },
    { t: 'Empotramiento', k: 'empotramiento empotrado fijo voladizo', m: 'm4', d: 'Apoyo que impide desplazarse y girar. Da 3 reacciones: Rx, Ry y un momento M.' },
    { t: 'Elemento de dos fuerzas', k: 'dos fuerzas eslabon biela puntal barra', m: 'm6', d: 'Barra con fuerzas solo en sus dos extremos y sin cargas en el medio. Su fuerza va exactamente a lo largo de la línea que une los extremos, así que aporta una sola incógnita.' },
    { t: 'Momento de una fuerza', k: 'momento momentos torque torca giro girar palanca', m: 'm5', d: 'Mide qué tanto una fuerza tiende a hacer girar un cuerpo alrededor de un punto. Es la fuerza por la distancia perpendicular desde el punto hasta la línea de acción.', f: '\\(M_O = F\\cdot d\\qquad M_O = x\\,F_y - y\\,F_x\\)', p: ['Elige el punto O respecto al cual calculas.', 'Descompón la fuerza en Fx y Fy.', 'Ubica el punto de aplicación (x, y) medido desde O.', 'Aplica M = x·Fy − y·Fx. Positivo es antihorario ↺.'] },
    { t: 'Distancia perpendicular (brazo)', k: 'brazo distancia perpendicular palanca', m: 'm5', d: 'Distancia más corta desde el punto O hasta la línea de acción de la fuerza. No es la distancia al punto donde se aplica la fuerza, salvo que la fuerza sea perpendicular.' },
    { t: 'Teorema de Varignon', k: 'varignon', m: 'm5', d: 'El momento de una fuerza es igual a la suma de los momentos de sus componentes. Por eso puedes calcular el giro de Fx y Fy por separado.', f: '\\(M_O = x\\,F_y - y\\,F_x\\)' },
    { t: 'Convención de signos', k: 'convencion signo horario antihorario positivo negativo', m: 'm5', d: 'Por costumbre, el giro antihorario ↺ es positivo y el horario ↻ es negativo. Puedes usar la contraria, pero no cambiarla a mitad del problema.' },
    { t: 'Par (momento de par)', k: 'par pares cupla momento de par', m: 'm5', d: 'Dos fuerzas iguales, opuestas y paralelas. Su suma es cero pero producen giro. Su momento vale lo mismo respecto a cualquier punto.', f: '\\(M = F\\cdot d\\)' },
    { t: 'Cuerpo rígido', k: 'cuerpo rigido viga vigas', m: 'm6', d: 'Cuerpo que no se deforma y en el que las fuerzas actúan en puntos distintos, así que puede girar. Necesita tres ecuaciones en 2D.', f: '\\(\\Sigma F_x = 0,\\ \\Sigma F_y = 0,\\ \\Sigma M = 0\\)', p: ['Dibuja el DCL con todas las reacciones.', 'Toma ΣM en el punto donde se cruzan más incógnitas: quedará una sola.', 'Usa ΣFy y ΣFx para las demás.', 'Comprueba con ΣM en otro punto: debe dar cero.'] },
    { t: 'Isostática', k: 'isostatica determinada', m: 'm6', d: 'Estructura con exactamente tantas incógnitas de reacción como ecuaciones de equilibrio (3 en 2D). Se resuelve solo con estática.' },
    { t: 'Hiperestática', k: 'hiperestatica indeterminada', m: 'm6', d: 'Estructura con más incógnitas que ecuaciones. La estática sola no alcanza para resolverla (por ejemplo, una viga con dos pasadores).' },
    { t: 'Inestable', k: 'inestable mecanismo', m: 'm6', d: 'Estructura con menos restricciones de las necesarias: puede moverse o girar, así que no está en equilibrio (por ejemplo, una viga sobre dos rodillos con carga inclinada).' },
    { t: 'Carga distribuida', k: 'carga distribuida distribuidas uniforme triangular trapezoidal kn m', m: 'm7', d: 'Carga repartida a lo largo de una longitud, en N/m o kN/m. Para el equilibrio se reemplaza por una sola fuerza resultante igual al área del diagrama, ubicada en su centroide.', f: '\\(\\text{Uniforme: } R = wL \\text{ en } L/2\\qquad \\text{Triangular: } R = \\tfrac12 wL \\text{ a } L/3 \\text{ del lado alto}\\)', p: ['Divide la carga en rectángulos y triángulos.', 'Calcula cada resultante: el área de su figura.', 'Ubícala en el centroide: L/2 en el rectángulo, L/3 del lado alto en el triángulo.', 'Usa esas resultantes en el DCL y resuelve como cuerpo rígido.'] },
    { t: 'La barra (x̄, ȳ, Ī)', k: 'barra barrita xbarra ybarra ibarra x barra y barra encima raya', m: 'm10', d: 'La barra encima de una letra indica "centroide". x̄ y ȳ son las coordenadas del centroide de toda la figura; x̄ᵢ y ȳᵢ (con subíndice i) son las del centroide de la pieza i; Ī es el momento de inercia respecto al eje que pasa por el centroide de una pieza. En el módulo hay un ejemplo guiado que llena la tabla paso a paso.', f: '\\(\\bar x = \\dfrac{\\Sigma A_i\\,\\bar x_i}{\\Sigma A_i}\\qquad \\bar y = \\dfrac{\\Sigma A_i\\,\\bar y_i}{\\Sigma A_i}\\)', p: ['Elige el origen (esquina de abajo a la izquierda).', 'Para cada pieza: x̄ᵢ = distancia al borde izquierdo + b/2 y ȳᵢ = distancia al borde de abajo + h/2.', 'Haz la tabla con Aᵢ, Aᵢ·x̄ᵢ y Aᵢ·ȳᵢ, y suma cada columna.', 'Divide: x̄ = ΣAᵢx̄ᵢ / ΣAᵢ y ȳ = ΣAᵢȳᵢ / ΣAᵢ.'] },
    { t: 'Sumatoria (Σ)', k: 'sumatoria sigma suma total', m: 'm10', d: 'La letra griega Σ significa "suma de todas las piezas". Por ejemplo, ΣAᵢ = A₁ + A₂ + … es el área total.' },
    { t: 'Centroide', k: 'centroide centro gravedad baricentro', m: 'm10', d: 'El punto de equilibrio de un área: su "centro" geométrico. En una figura compuesta se calcula con un promedio pesado por el área.', f: '\\(\\bar y = \\dfrac{\\Sigma A_i\\,\\bar y_i}{\\Sigma A_i}\\)' },
    { t: 'Fricción seca', k: 'friccion rozamiento roce deslizar deslizamiento', m: 'm8', d: 'Fuerza en la superficie de contacto que se opone al deslizamiento. Antes de deslizar vale solo lo necesario para el equilibrio; su máximo es μs·N.', f: '\\(f \\le \\mu_s N\\qquad f_{\\text{máx}} = \\mu_s N\\)', p: ['Supón que el cuerpo está en equilibrio y calcula la fricción necesaria.', 'Calcula la normal N y la fricción máxima μs·N.', 'Si la necesaria es menor que la máxima, no desliza.', 'Si te piden el caso "a punto de deslizar", usa f = μs·N.'] },
    { t: 'Coeficiente de fricción estático', k: 'coeficiente estatico mu s μs', m: 'm8', d: 'Número μs que dice cuánta fricción máxima puede dar una superficie antes de deslizar: f máx = μs·N.' },
    { t: 'Coeficiente de fricción cinético', k: 'coeficiente cinetico mu k μk', m: 'm8', d: 'Número μk que se usa cuando el cuerpo ya está deslizando: f = μk·N. Suele ser menor que μs.' },
    { t: 'Ángulo crítico', k: 'angulo critico friccion reposo plano inclinado', m: 'm8', d: 'Inclinación máxima de un plano antes de que un bloque empiece a deslizar.', f: '\\(\\tan\\theta_{\\text{crit}} = \\mu_s\\)' },
    { t: 'Volcamiento', k: 'volcamiento volteo voltear volcar', m: 'm8', d: 'Cuando la fuerza empuja alto, el bloque puede voltearse antes de deslizar. En el caso límite la normal y la fricción se concentran en la esquina de giro; compara qué pasa primero.' },
    { t: 'Armadura', k: 'armadura armaduras cercha cerchas celosia', m: 'm9', d: 'Estructura de barras unidas en nodos con pasadores y cargadas solo en los nodos. Cada barra está en tensión o en compresión.', p: ['Calcula las reacciones con la armadura completa.', 'Método de nodos: empieza por un nodo con máximo dos incógnitas y usa ΣFx = 0 y ΣFy = 0.', 'Método de secciones: corta por máximo tres barras y toma momentos donde se cruzan dos de ellas.', 'Supón todas en tensión: si sale negativo, está en compresión.'] },
    { t: 'Nodo', k: 'nodo nodos nudo junta', m: 'm9', d: 'Punto donde se unen las barras de una armadura. En el método de nodos se analiza cada uno como una partícula.' },
    { t: 'Tensión y compresión', k: 'tension compresion traccion', m: 'm9', d: 'En tensión la barra se estira y jala los nodos. En compresión se acorta y los empuja. Si supusiste tensión y te sale negativo, es compresión.' },
    { t: 'Método de los nodos', k: 'metodo nodos', m: 'm9', d: 'Se analiza cada nodo como una partícula con ΣFx = 0 y ΣFy = 0, empezando por uno con máximo dos incógnitas.' },
    { t: 'Método de las secciones', k: 'metodo secciones corte cortar', m: 'm9', d: 'Se corta la armadura por máximo tres barras y se analiza un lado como cuerpo rígido. Ideal cuando solo te piden barras del centro.' },
    { t: 'Barra de fuerza cero', k: 'fuerza cero barra cero', m: 'm9', d: 'Barra que no lleva fuerza. Pasa en un nodo sin carga con dos barras no colineales (ambas valen cero) o con tres barras, dos colineales (la tercera vale cero).' },
    { t: 'Armadura determinada', k: 'determinada b r 2n', m: 'm9', d: 'Una armadura plana se puede resolver solo con estática si el número de barras más reacciones es igual al doble de nodos.', f: '\\(b + r = 2n\\)' },
    { t: 'Momento de inercia', k: 'inercia momento de inercia segundo momento area', m: 'm10', d: 'Mide qué tan lejos de un eje está repartida el área de una sección. Cada pedacito cuenta con su distancia al cuadrado, por eso el área lejana pesa más. Se mide en mm⁴ o m⁴ y nunca es negativo.', f: '\\(\\text{Rectángulo: } \\bar I = \\dfrac{b\\,h^3}{12}\\)', p: ['Divide la sección en piezas de la tabla (los huecos con signo negativo).', 'Calcula el centroide total ȳ si te piden el eje centroidal.', 'Para cada pieza: d = |ȳ − ȳᵢ| e I = Ī + A·d².', 'Suma todas las piezas y resta los huecos.'] },
    { t: 'Teorema de Steiner (ejes paralelos)', k: 'steiner ejes paralelos paralelo traslado', m: 'm10', d: 'Pasa el momento de inercia del eje centroidal a cualquier eje paralelo sumando el área por la distancia al cuadrado. Siempre se parte del eje centroidal de la pieza.', f: '\\(I = \\bar I + A\\,d^2\\)' },
    { t: 'Radio de giro', k: 'radio giro', m: 'm10', d: 'Distancia a la que habría que concentrar toda el área para tener el mismo momento de inercia.', f: '\\(k = \\sqrt{I/A}\\)' },
    { t: 'Momento polar de inercia', k: 'polar momento polar torsion', m: 'm10', d: 'Momento de inercia respecto a un punto (no a un eje). Se usa en torsión de ejes.', f: '\\(J_O = I_x + I_y\\)' }
  ];
  G.forEach(g => { g.kt = new Set(toks(g.t + ' ' + g.k)); g.tt = toks(g.t); g.dt = toks(g.d); });

  /* ---------- índice de la página ---------- */
  let DOCS = [];
  const blockSel = '.concept, article.ex, .tile, .ej, .vgroup';
  function texOf(container) {
    try {
      const items = MathJax.startup.document.math;
      for (const it of items) if (it.typesetRoot === container) return it.math;
    } catch (e) { /* MathJax aún no está listo */ }
    return '';
  }
  const cleanTex = t => t.replace(/\\(text|mathrm|operatorname)\{([^}]*)\}/g, '$2').replace(/\\cdot/g, '·').replace(/\\(Sigma)/g, 'Σ').replace(/\\(theta)/g, 'θ').replace(/\\(mu)/g, 'μ').replace(/\\(pi)/g, 'π').replace(/\\[a-zA-Z]+/g, ' ').replace(/[{}^]/g, '').replace(/\s+/g, ' ').trim();
  function textOf(el) {
    const c = el.cloneNode(true);
    const om = el.querySelectorAll ? el.querySelectorAll('mjx-container') : [], cm = c.querySelectorAll('mjx-container');
    cm.forEach((m, i) => { const t = om[i] ? cleanTex(texOf(om[i])) : ''; m.replaceWith(document.createTextNode(t ? ' ' + t + ' ' : ' ')); });
    c.querySelectorAll('svg, script, style, mjx-container, .quiz, button, .ej-h, .hint, .solx, .ej-act, .tag, .cap').forEach(n => n.remove());
    return c.textContent.replace(/\s+/g, ' ').trim();
  }
  function titleOf(el) {
    const h = el.querySelector('h3, h4, .tag, .q, legend');
    return h ? h.textContent.replace(/\s+/g, ' ').trim() : '';
  }
  function indexDoc(root, external) {
    root.querySelectorAll(blockSel).forEach(el => {
      if (el.closest('#asst-panel')) return;
      if (el.matches('.ej') && typeof EJ !== 'undefined') return;
      const mod = el.closest('.mod');
      const title = titleOf(el), text = textOf(el);
      if (text.length < 20) return;
      DOCS.push({ kind: 'sec', el: external ? null : el, mod: mod ? mod.id : '', title, text, tk: toks(title + ' ' + title + ' ' + text), ext: external });
    });
  }
  function indexExercises() {
    if (typeof EJ === 'undefined') return;
    EJ.forEach((e, i) => DOCS.push({ kind: 'ej', n: i + 1, t: e.t, title: 'Ejercicio #' + (i + 1), text: e.q, lvl: e.n, tk: toks(e.q + ' ' + (e.h || '')) }));
  }
  function buildIndex() {
    DOCS = [];
    indexDoc(document, false);
    indexExercises();
    computeIdf();
  }
  let IDF = {};
  function computeIdf() {
    const df = {};
    DOCS.forEach(d => new Set(d.tk).forEach(w => df[w] = (df[w] || 0) + 1));
    const N = DOCS.length + 1;
    IDF = {};
    Object.keys(df).forEach(w => IDF[w] = Math.log(1 + N / df[w]));
  }
  const match = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a)));
  function scoreDoc(q, d) {
    let s = 0;
    q.forEach(w => {
      let best = 0;
      for (const x of d.tk) if (match(w, x)) { best = Math.max(best, w === x ? 1 : 0.7); if (best === 1) break; }
      if (best) s += best * (IDF[w] || 1.5);
    });
    return s / Math.sqrt(4 + d.tk.length / 30);
  }
  function scoreGloss(q, g, raw) {
    let s = 0;
    q.forEach(w => {
      let hit = 0;
      g.kt.forEach(x => { if (match(w, x)) hit = Math.max(hit, w === x ? 1 : 0.75); });
      if (hit) s += hit * 3;
      else if (g.dt.some(x => match(w, x))) s += 0.4;
    });
    if (norm(raw).includes(norm(g.t))) s += 4;
    if (g.tt.length && g.tt.every(t => q.some(w => match(w, t)))) s += 2;
    return s;
  }

  /* intentar indexar también la página "Aprende" desde otras páginas */
  async function indexRemote() {
    if (PAGE === 'idx') return;
    try {
      const r = await fetch('./index.html', { cache: 'force-cache' });
      if (!r.ok) return;
      const html = await r.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      indexDoc(doc, true);
      computeIdf();
    } catch (e) { /* sin acceso (por ejemplo abierto como archivo local): solo glosario y esta página */ }
  }

  /* ---------- calculadoras ---------- */
  const N_RE = '(-?\\d+(?:[.,]\\d+)?)';
  function calc(raw) {
    const q = norm(raw).replace(/º/g, '°');
    let m;
    // peso
    if (/peso|pesa|newton|en n\b/.test(q) && (m = q.match(new RegExp(N_RE + '\\s*(kg|kilo)')))) {
      const kg = num(m[1]), W = kg * 9.81;
      return { title: 'Peso de ' + fmt(kg) + ' kg', html: `<div class="formula">\\(W = m\\,g = ${fmt(kg)}\\cdot 9.81 = ${fmt(W)}\\ \\text{N}\\)</div><p>Recuerda: los kilogramos son masa. En las ecuaciones de equilibrio usa el peso en newtons.</p>`, mod: 'm1' };
    }
    // componentes
    if (/component|descompon|fx|fy/.test(q) && (m = q.match(new RegExp(N_RE + '\\s*(kn|n)\\b[^\\d-]*' + N_RE + '\\s*(°|grados|deg)')))) {
      const F = num(m[1]), u = m[2] === 'kn' ? 'kN' : 'N', a = num(m[3]);
      const fromY = /(eje y|con y|desde y|respecto a y|vertical)/.test(q);
      const r = a * Math.PI / 180;
      const fx = fromY ? F * Math.sin(r) : F * Math.cos(r), fy = fromY ? F * Math.cos(r) : F * Math.sin(r);
      const cx = fromY ? '\\operatorname{sen}' : '\\cos', cy = fromY ? '\\cos' : '\\operatorname{sen}';
      return { title: 'Componentes de ' + fmt(F) + ' ' + u + ' a ' + fmt(a) + '°', html: `<p>Ángulo medido desde el eje ${fromY ? 'y' : 'x'}${fromY ? '' : ' (si lo mides desde el eje y, escribe "desde el eje y")'}.</p><div class="formula">\\(F_x = ${fmt(F)}\\,${cx} ${fmt(a)}^\\circ = ${fmt(fx)}\\ \\text{${u}}\\)<br>\\(F_y = ${fmt(F)}\\,${cy} ${fmt(a)}^\\circ = ${fmt(fy)}\\ \\text{${u}}\\)</div><p>Los signos dependen del cuadrante hacia donde apunta la fuerza.</p>`, mod: 'm2' };
    }
    // momento
    if (/momento|torque|torca/.test(q) && !/inercia/.test(q) && (m = q.match(new RegExp(N_RE + '\\s*(kn|n)\\b[^\\d-]*' + N_RE + '\\s*(m|cm|mm)\\b')))) {
      const F = num(m[1]), u = m[2] === 'kn' ? 'kN' : 'N', dv = num(m[3]), du = m[4];
      const d = du === 'cm' ? dv / 100 : du === 'mm' ? dv / 1000 : dv;
      const M = F * d;
      return { title: 'Momento de ' + fmt(F) + ' ' + u + ' a ' + fmt(dv) + ' ' + du, html: `<div class="formula">\\(M = F\\cdot d = ${fmt(F)}\\cdot ${fmt(d, 4)} = ${fmt(M, 3)}\\ \\text{${u}·m}\\)</div><p>Esto vale si la fuerza es perpendicular a la distancia. Si está inclinada, usa solo la componente perpendicular o \\(M = x\\,F_y - y\\,F_x\\).</p>`, mod: 'm5' };
    }
    // inercia de rectángulo
    if (/inercia|rectangul|seccion/.test(q) && (m = q.match(new RegExp(N_RE + '\\s*(?:mm|cm|m)?\\s*(?:x|×|\\*|por)\\s*' + N_RE)))) {
      const b = num(m[1]), h = num(m[2]);
      const Ic = b * h ** 3 / 12, Ib = b * h ** 3 / 3, A = b * h;
      return { title: 'Rectángulo de ' + fmt(b) + ' × ' + fmt(h), html: `<p>Tomo el primer número como base b (paralela al eje x) y el segundo como altura h.</p><div class="formula">\\(A = ${fmt(b)}\\cdot ${fmt(h)} = ${fmt(A)}\\)<br>\\(\\bar I_x = \\dfrac{b\\,h^3}{12} = \\dfrac{${fmt(b)}(${fmt(h)})^3}{12} = ${fmt(Ic, 1)}\\)<br>\\(I_{base} = \\dfrac{b\\,h^3}{3} = ${fmt(Ib, 1)}\\)<br>\\(k = \\sqrt{\\bar I_x/A} = ${fmt(Math.sqrt(Ic / A))}\\)</div><p>Las unidades son las de tus medidas a la cuarta (por ejemplo, mm⁴).</p>`, mod: 'm10' };
    }
    // resorte
    if (/resorte|muelle/.test(q) && (m = q.match(new RegExp(N_RE + '\\s*n\\s*/\\s*m'))) && (m2 = q.match(new RegExp(N_RE + '\\s*(cm|mm|m)\\b(?!\\s*\\/)')))) {
      const k = num(m[1]); let s = num(m2[1]); const su = m2[2];
      const sm = su === 'cm' ? s / 100 : su === 'mm' ? s / 1000 : s;
      return { title: 'Fuerza del resorte', html: `<div class="formula">\\(F = k\\,s = ${fmt(k)}\\cdot ${fmt(sm, 4)} = ${fmt(k * sm)}\\ \\text{N}\\)</div><p>Pasa el alargamiento a metros antes de multiplicar.</p>`, mod: 'm3' };
    }
    // resultante de varias fuerzas "F a θ"
    if (/resultante|sumar|suma/.test(q)) {
      const re = new RegExp(N_RE + '\\s*(kn|n)\\b[^\\d-]*?' + N_RE + '\\s*(°|grados)', 'g');
      const fs = []; let mm;
      while ((mm = re.exec(q))) fs.push({ F: num(mm[1]), u: mm[2] === 'kn' ? 'kN' : 'N', a: num(mm[3]) });
      if (fs.length >= 2) {
        let sx = 0, sy = 0; const u = fs[0].u;
        const rows = fs.map(f => { const r = f.a * Math.PI / 180, fx = f.F * Math.cos(r), fy = f.F * Math.sin(r); sx += fx; sy += fy; return `\\(${fmt(f.F)}\\ \\text{a}\\ ${fmt(f.a)}^\\circ:\\ F_x = ${fmt(fx)},\\ F_y = ${fmt(fy)}\\)`; });
        const R = Math.hypot(sx, sy); let th = Math.atan2(sy, sx) * 180 / Math.PI; if (th < 0) th += 360;
        return { title: 'Resultante de ' + fs.length + ' fuerzas', html: `<p>Ángulos medidos desde +x en sentido antihorario.</p><div class="formula">${rows.join('<br>')}<br>\\(\\Sigma F_x = ${fmt(sx)}\\qquad \\Sigma F_y = ${fmt(sy)}\\)<br>\\(R = \\sqrt{${fmt(sx)}^2 + ${fmt(sy)}^2} = ${fmt(R)}\\ \\text{${u}}\\)<br>\\(\\theta = ${fmt(th, 1)}^\\circ\\)</div>`, mod: 'm2' };
      }
    }
    // ángulo crítico
    if (/(angulo|critico|inclin)/.test(q) && (m = q.match(new RegExp('(?:mu|μ|coeficiente)[^\\d]*' + N_RE)))) {
      const mu = num(m[1]), th = Math.atan(mu) * 180 / Math.PI;
      return { title: 'Ángulo crítico para μs = ' + fmt(mu), html: `<div class="formula">\\(\\theta = \\tan^{-1}(\\mu_s) = \\tan^{-1}(${fmt(mu)}) = ${fmt(th, 1)}^\\circ\\)</div><p>Con más inclinación que esa, el bloque desliza solo.</p>`, mod: 'm8' };
    }
    return null;
  }
  let m2;

  /* ---------- respuesta ---------- */
  const EX_INTENT = /(ejercicio|ejemplo|problema|practica|practicar|reto)/;
  const HOW_INTENT = /(como|pasos|paso a paso|resolver|resuelvo|resuelve|metodo|procedimiento|plantear|empiezo)/;
  function findTema(q) {
    const g = bestGloss(toks(q), q);
    if (g && g.s >= 3) return MOD_TEMA[g.g.m];
    return null;
  }
  function bestGloss(qt, raw) {
    let best = null;
    G.forEach(g => { const s = scoreGloss(qt, g, raw); if (!best || s > best.s) best = { g, s }; });
    return best;
  }
  function linkModule(m, label) {
    return `<a class="asst-go" href="${modLink(m)}" data-mod="${m}">${esc(label || ('Ver en la guía: ' + MOD[m]))} →</a>`;
  }
  function exLink(n) {
    return PAGE === 'ej' ? `<a class="asst-go" href="#ej-${n}" data-ej="${n}">Ir al ejercicio #${n} →</a>` : `<a class="asst-go" href="ejercicios.html${Q}#ej-${n}">Abrir ejercicio #${n} →</a>`;
  }
  function glossCard(g, how) {
    let h = `<div class="asst-card"><b class="asst-t">${esc(g.t)}</b><p>${esc(g.d)}</p>`;
    if (g.f) h += `<div class="formula">${g.f}</div>`;
    if (g.p && how) h += `<p class="asst-sub">Cómo se resuelve:</p><ol>${g.p.map(x => '<li>' + esc(x) + '</li>').join('')}</ol>`;
    else if (g.p) h += `<button type="button" class="asst-chip" data-ask="cómo se resuelve ${esc(g.t.toLowerCase())}">Ver los pasos</button>`;
    h += linkModule(g.m) + '</div>';
    return h;
  }
  function secCard(d) {
    const snip = d.text.length > 220 ? d.text.slice(0, 217).replace(/\s+\S*$/, '') + '…' : d.text;
    const where = d.mod && MOD[d.mod] ? 'Módulo: ' + MOD[d.mod] : '';
    let go = '';
    if (d.el) go = `<button type="button" class="asst-go asst-btn" data-goto="${DOCS.indexOf(d)}">Ir a esta parte →</button>`;
    else if (d.mod) go = linkModule(d.mod, 'Abrir en la guía');
    return `<div class="asst-card asst-sec"><b class="asst-t">${esc(d.title || 'En la página')}</b>${where ? `<span class="asst-where">${esc(where)}</span>` : ''}<p>${esc(snip)}</p>${go}</div>`;
  }
  function answer(raw) {
    const q = raw.trim();
    if (!q) return '';
    const qn = norm(q);
    if (/^(hola|buenas|hey|saludos)\b/.test(qn)) return `<p>¡Hola! Pregúntame un término ("¿qué es un pasador?"), cómo se resuelve algo ("cómo resuelvo una armadura"), pídeme un ejercicio o un cálculo ("componentes de 200 N a 25°"). También puedes <b>señalar</b> una parte de la página para que te la explique.</p>`;
    if (/(gracias|genial|perfecto)/.test(qn) && qn.length < 25) return '<p>¡Con gusto! Sigue preguntando cuando quieras.</p>';
    const out = [];
    const c = calc(q);
    if (c) {
      out.push(`<div class="asst-card"><b class="asst-t">${esc(c.title)}</b>${c.html}${c.mod ? linkModule(c.mod) : ''}</div>`);
    }
    const qt = toks(q);
    const bg = bestGloss(qt, q);
    const wantsEx = EX_INTENT.test(qn) && !c;
    const how = HOW_INTENT.test(qn);
    if (wantsEx) {
      const tema = findTema(q);
      let pool = DOCS.filter(d => d.kind === 'ej' && (!tema || d.t === tema));
      if (/facil|basico|sencillo/.test(qn)) pool = pool.filter(d => d.lvl === 1);
      if (/dificil|avanzado|reto|libro/.test(qn)) pool = pool.filter(d => d.lvl >= 3 || d.lvl === 2);
      if (pool.length) {
        const pick = pool.sort(() => Math.random() - 0.5).slice(0, 3);
        out.push(`<p>${tema ? 'Ejercicios de ' + esc(MOD[TEMA_MOD[tema]] || 'este tema').toLowerCase() : 'Algunos ejercicios'} para practicar:</p>` + pick.map(d => `<div class="asst-card"><b class="asst-t">${d.title} · ${'●'.repeat(d.lvl)}${'○'.repeat(3 - d.lvl)}</b><p>${esc(d.text)}</p>${exLink(d.n)}</div>`).join(''));
      } else {
        const tm = tema ? TEMA_MOD[tema] : null;
        out.push(`<p>Los ejercicios están en la página Ejercicios${tema ? ', filtrados por tema' : ''}.</p><a class="asst-go" href="ejercicios.html${Q}${tema ? '#' + tema : ''}">Abrir ejercicios →</a>` + (tm ? linkModule(tm, 'Y el ejemplo resuelto del módulo') : ''));
      }
      if (bg && bg.s >= 3 && bg.g.p) out.push(glossCard(bg.g, true));
      return out.join('');
    }
    if (bg && bg.s >= 2.5 && !c) out.push(glossCard(bg.g, how));
    else if (bg && bg.s >= 2.5 && c) out.push(`<p class="asst-sub">Relacionado:</p>` + glossCard(bg.g, false));
    // secciones de la página
    const secs = DOCS.filter(d => d.kind === 'sec').map(d => ({ d, s: scoreDoc(qt, d) })).filter(x => x.s > 0.9).sort((a, b) => b.s - a.s).slice(0, bg && bg.s >= 2.5 ? 2 : 3);
    if (secs.length && !c) out.push(`<p class="asst-sub">${out.length ? 'También en la guía:' : 'Encontré esto en la guía:'}</p>` + secs.map(x => secCard(x.d)).join(''));
    if (!out.length) {
      return `<p>No encontré eso en la guía. Prueba con otras palabras o con alguno de estos temas:</p><div class="asst-chips">${['fuerza', 'componentes', 'DCL', 'momento', 'cuerpo rígido', 'carga distribuida', 'fricción', 'armaduras', 'momento de inercia'].map(t => `<button type="button" class="asst-chip" data-ask="¿qué es ${t}?">${t}</button>`).join('')}</div><p class="asst-sub">También entiendo cálculos como "peso de 25 kg" o "componentes de 100 N a 30°".</p>`;
    }
    return out.join('');
  }

  /* ---------- explicar una parte señalada ---------- */
  function explain(el) {
    const block = el.closest('.concept, article.ex, .tile, .ej, .step, fieldset.qz, tr, .vgroup, .mod-head, .prose, .fig, .page-hero') || el;
    const host = block.matches('.fig') ? (block.closest('.concept, article.ex, .ej') || block) : block;
    const title = titleOf(host) || (host.matches('tr') ? 'Fila de la tabla' : host.matches('.fig') ? 'Figura' : 'Esta parte');
    const text = textOf(host);
    const mod = (host.closest('.mod') || {}).id || '';
    let h = `<div class="asst-card"><span class="asst-where">Señalaste${mod && MOD[mod] ? ' · ' + esc(MOD[mod]) : ''}</span><b class="asst-t">${esc(title)}</b>`;
    if (block.matches('.fig') || host.querySelector('.fig svg')) h += `<p>La figura muestra el caso descrito. Las flechas <b style="color:var(--force)">rojas</b> son cargas o fuerzas aplicadas y las <b style="color:var(--react)">azules</b> son reacciones o fuerzas que buscas; las líneas grises con flechas en las puntas son cotas (medidas).</p>`;
    const paras = [...host.querySelectorAll('.ctext > p:not(.mini), .prose p, p.q, .step span, legend, td, .tile p, li')].filter(p => !p.closest('#asst-panel') && p.textContent.trim().length > 15).slice(0, 3);
    if (paras.length) h += `<p class="asst-sub">Lo que dice:</p><ul>${paras.map(p => '<li>' + p.innerHTML + '</li>').join('')}</ul>`;
    else {
      const sentences = text.replace(title, '').split(/(?<=[.:!?])\s+/).filter(s => s.length > 25).slice(0, 3);
      if (sentences.length) h += `<p class="asst-sub">Lo que dice:</p><ul>${sentences.map(s => '<li>' + esc(s) + '</li>').join('')}</ul>`;
    }
    const mini = host.querySelector('.ctext > p.mini');
    if (mini) h += `<p class="asst-sub">Ejemplo o consejo:</p><p>${mini.innerHTML}</p>`;
    const fs = [...host.querySelectorAll('.formula')].slice(0, 2);
    if (fs.length) h += `<p class="asst-sub">Fórmula${fs.length > 1 ? 's' : ''}:</p>` + fs.map(f => `<div class="formula">${f.innerHTML}</div>`).join('');
    h += '</div>';
    // términos del glosario presentes
    const tt = toks(title + ' ' + text);
    const found = G.map(g => ({ g, s: scoreGloss(tt, g, title + ' ' + text) })).filter(x => x.s >= 4).sort((a, b) => b.s - a.s).slice(0, 3);
    if (found.length) h += `<p class="asst-sub">Términos que aparecen aquí:</p>` + found.map(x => `<div class="asst-card asst-mini"><b class="asst-t">${esc(x.g.t)}</b><p>${esc(x.g.d)}</p>${x.g.f ? `<div class="formula">${x.g.f}</div>` : ''}</div>`).join('');
    // ejercicios relacionados
    const tema = host.matches('.ej') ? null : (MOD_TEMA[mod] || (found[0] && MOD_TEMA[found[0].g.m]));
    if (tema) {
      const ej = DOCS.filter(d => d.kind === 'ej' && d.t === tema).slice(0, 2);
      if (ej.length) h += `<p class="asst-sub">Para practicar:</p>` + ej.map(d => `<div class="asst-card asst-mini"><b class="asst-t">${d.title}</b><p>${esc(d.text)}</p>${exLink(d.n)}</div>`).join('');
      else h += `<a class="asst-go" href="ejercicios.html${Q}#${tema}">Practicar este tema →</a>`;
    }
    if (host.matches('.ej')) h += `<p class="asst-sub">Consejo:</p><p>Primero usa el botón «Pista». Si sigues trabado, abre la solución paso por paso y compárala con lo que hiciste.</p>`;
    return h;
  }

  /* ---------- interfaz ---------- */
  const fab = document.createElement('button');
  fab.type = 'button'; fab.id = 'asst-fab'; fab.className = 'asst-fab';
  fab.setAttribute('aria-haspopup', 'dialog'); fab.setAttribute('aria-controls', 'asst-panel');
  fab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.3"/><path d="M12 16.5h.01"/></svg><span>Asistente</span>';
  const panel = document.createElement('section');
  panel.id = 'asst-panel'; panel.className = 'asst-panel'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Asistente de estática');
  panel.innerHTML = `
    <header class="asst-head"><div><b>Asistente de estática</b><span>Pregunta, calcula o señala algo de la página</span></div>
      <button type="button" class="asst-x" aria-label="Cerrar asistente">✕</button></header>
    <div class="asst-log" aria-live="polite"></div>
    <div class="asst-tools">
      <button type="button" class="asst-chip asst-point"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4l7 17 2.5-7.5L21 11z"/></svg>Señalar en la página</button>
    </div>
    <form class="asst-form"><input type="text" class="asst-in" placeholder="Ej.: ¿qué es un pasador?" aria-label="Escribe tu pregunta" autocomplete="off"><button type="submit" class="asst-send" aria-label="Enviar">↑</button></form>
    <p class="asst-err" role="alert"></p>`;
  document.body.append(fab, panel);
  const log = panel.querySelector('.asst-log'), input = panel.querySelector('.asst-in'), err = panel.querySelector('.asst-err');

  function typeset(node) {
    if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(() => {});
  }
  function add(html, who) {
    const d = document.createElement('div');
    d.className = 'asst-msg ' + (who === 'me' ? 'asst-me' : 'asst-bot');
    d.innerHTML = html;
    log.append(d);
    typeset(d);
    if (who === 'me') log.scrollTop = log.scrollHeight;
    else log.scrollTop = Math.max(0, d.offsetTop - (d.previousElementSibling ? d.previousElementSibling.offsetHeight + 18 : 8));
    return d;
  }
  let greeted = false;
  function greet() {
    if (greeted) return; greeted = true;
    const chips = ['¿Qué es un DCL?', 'Cómo resuelvo una armadura', 'Componentes de 200 N a 25°', 'Dame un ejercicio de fricción', 'Peso de 25 kg', 'Inercia de un rectángulo de 60 x 20'];
    add(`<p>Hola. Puedo explicarte términos, decirte los pasos para resolver cada tipo de problema, buscarte ejercicios y hacer cálculos rápidos. Con <b>Señalar en la página</b> haces clic en cualquier parte y te la explico.</p><div class="asst-chips">${chips.map(c => `<button type="button" class="asst-chip" data-ask="${esc(c)}">${esc(c)}</button>`).join('')}</div>`);
  }
  function open(focus = true) {
    panel.hidden = false; fab.setAttribute('aria-expanded', 'true'); fab.classList.add('on');
    if (!DOCS.length) buildIndex();
    greet();
    if (focus) setTimeout(() => input.focus(), 30);
  }
  function close() { panel.hidden = true; fab.setAttribute('aria-expanded', 'false'); fab.classList.remove('on'); fab.focus(); }
  function ask(q) {
    open(false);
    if (!DOCS.length) buildIndex();
    add('<p>' + esc(q) + '</p>', 'me');
    add(answer(q));
  }
  fab.addEventListener('click', () => panel.hidden ? open() : close());
  panel.querySelector('.asst-x').addEventListener('click', close);
  panel.querySelector('.asst-form').addEventListener('submit', e => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) { err.textContent = 'Escribe una pregunta primero.'; input.focus(); return; }
    err.textContent = '';
    input.value = '';
    ask(q);
  });
  input.addEventListener('input', () => { err.textContent = ''; });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (picking) stopPick(); else if (!panel.hidden) close(); }
  });

  /* navegación desde las respuestas */
  function goEl(el) {
    const mod = el.closest('.mod[id^="m"]');
    if (mod && mod.hidden && window.estaticaShowModule) window.estaticaShowModule(mod.id);
    requestAnimationFrame(() => {
      el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      el.classList.add('asst-flash'); setTimeout(() => el.classList.remove('asst-flash'), 1600);
    });
    if (matchMedia('(max-width: 640px)').matches) close();
  }
  panel.addEventListener('click', e => {
    const chip = e.target.closest('[data-ask]');
    if (chip) { ask(chip.dataset.ask); return; }
    const g = e.target.closest('[data-goto]');
    if (g) { const d = DOCS[Number(g.dataset.goto)]; if (d && d.el) goEl(d.el); return; }
    const mo = e.target.closest('a[data-mod]');
    if (mo && PAGE === 'idx' && window.estaticaShowModule) { e.preventDefault(); window.estaticaShowModule(mo.dataset.mod, true); if (matchMedia('(max-width: 640px)').matches) close(); return; }
    const ej = e.target.closest('a[data-ej]');
    if (ej && PAGE === 'ej') { e.preventDefault(); const t = document.getElementById('ej-' + ej.dataset.ej); if (t) { if (t.hidden && window.estaticaShowAllEj) window.estaticaShowAllEj(); goEl(t); } }
  });

  /* ---------- modo señalar ---------- */
  let picking = false, hoverEl = null;
  const pickSel = '.concept, article.ex, .tile, .ej, .step, fieldset.qz, tbody tr, .vgroup, .fig, .prose, .mod-head';
  const tip = document.createElement('div');
  tip.className = 'asst-pickbar'; tip.hidden = true;
  tip.innerHTML = '<span>Haz clic en la parte que quieres que te explique</span><button type="button">Cancelar</button>';
  document.body.append(tip);
  tip.querySelector('button').addEventListener('click', () => stopPick());
  function candidate(t) {
    if (!t || t.closest('#asst-panel, #asst-fab, .asst-pickbar, nav, footer')) return null;
    return t.closest(pickSel);
  }
  function onMove(e) {
    const c = candidate(e.target);
    if (c === hoverEl) return;
    if (hoverEl) hoverEl.classList.remove('asst-hl');
    hoverEl = c;
    if (c) c.classList.add('asst-hl');
  }
  function onPick(e) {
    const c = candidate(e.target);
    if (!c) return;
    e.preventDefault(); e.stopPropagation();
    stopPick();
    open(false);
    if (!DOCS.length) buildIndex();
    add('<p>Explícame esta parte: «' + esc((titleOf(c) || textOf(c)).slice(0, 80)) + '»</p>', 'me');
    add(explain(c));
  }
  function startPick() {
    picking = true; tip.hidden = false; document.body.classList.add('asst-picking');
    if (matchMedia('(max-width: 640px)').matches) panel.hidden = true;
    document.addEventListener('mouseover', onMove, true);
    document.addEventListener('click', onPick, true);
  }
  function stopPick() {
    picking = false; tip.hidden = true; document.body.classList.remove('asst-picking');
    if (hoverEl) hoverEl.classList.remove('asst-hl'); hoverEl = null;
    document.removeEventListener('mouseover', onMove, true);
    document.removeEventListener('click', onPick, true);
  }
  panel.querySelector('.asst-point').addEventListener('click', () => picking ? stopPick() : startPick());

  /* ---------- preguntar por un texto seleccionado ---------- */
  const selBtn = document.createElement('button');
  selBtn.type = 'button'; selBtn.className = 'asst-selbtn'; selBtn.hidden = true; selBtn.textContent = 'Preguntar al asistente';
  document.body.append(selBtn);
  let selText = '';
  document.addEventListener('mouseup', e => {
    if (e.target.closest('#asst-panel, .asst-selbtn') || picking) return;
    setTimeout(() => {
      const sel = window.getSelection();
      const t = sel ? sel.toString().replace(/\s+/g, ' ').trim() : '';
      if (t.length < 2 || t.length > 120 || !sel.rangeCount) { selBtn.hidden = true; return; }
      const r = sel.getRangeAt(0).getBoundingClientRect();
      selText = t;
      selBtn.style.top = Math.max(8, r.top + window.scrollY - 40) + 'px';
      selBtn.style.left = Math.max(8, Math.min(window.innerWidth - 190, r.left + window.scrollX + r.width / 2 - 85)) + 'px';
      selBtn.hidden = false;
    }, 0);
  });
  document.addEventListener('mousedown', e => { if (!e.target.closest('.asst-selbtn')) selBtn.hidden = true; });
  selBtn.addEventListener('click', () => {
    selBtn.hidden = true;
    const q = selText.split(' ').length <= 5 ? '¿Qué es ' + selText + '?' : selText;
    ask(q);
  });

  /* índice: ahora y cuando cambie la página */
  window.addEventListener('load', () => { buildIndex(); indexRemote(); });
})();
