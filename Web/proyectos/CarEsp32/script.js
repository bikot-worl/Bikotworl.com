const $ = id => document.getElementById(id), NS = 'http://www.w3.org/2000/svg';
let profile = 'bikot';
const S = { ena: 0, in1: 0, in2: 0, in3: 0, in4: 0, enb: 0, buz: 0, led: 0, val: 255, last: 'ninguno', txCount: 0 };
let watchdogT = null;
let holdInterval = null;
let activeHoldBtn = null;

const PROFILES = {
  bikot: {
    title: 'Diagrama de conexión',
    lead: 'Cableado interactivo de Bikot_Car con ESP32 y puente H L298N por Bluetooth Classic. Mantén pulsado un comando y mira qué cables y motores se activan.',
    codeHeading: 'Código del ESP32 (Bikot_Car)',
    codeNote: 'Usa el núcleo ESP32 3.x de Arduino, porque el código llama a <b>ledcAttach</b>.',
    filename: 'Bikot_Car.ino',
    srcId: 'src-bikot',
    statusInit: 'Cliente Bluetooth Classic conectado a Bikot_Car.',
    hasAccessories: true,
    hasSpeedPins: true,
    hasWatchdog: false,
    pinsLeft: [['GPIO23', 60], ['GPIO22', 100], ['GPIO13', 150], ['GPIO12', 180], ['GPIO14', 210], ['GPIO27', 240], ['GPIO26', 270], ['GPIO25', 300], ['GND', 350], ['VIN', 380]],
    pinsDrv: [['ENA', 180], ['IN1', 210], ['IN2', 240], ['IN3', 270], ['IN4', 300], ['ENB', 330]],
    pinsOut: [['OUT1', 155], ['OUT2', 185], ['OUT3', 265], ['OUT4', 295]],
    info: [
      ['Un carrito en tu bolsillo', 'El ESP32 se anuncia como «Bikot_Car» por Bluetooth Classic. Desde el teléfono envías una letra por comando: F, B, L y R para moverte, H, G, I y J para las diagonales, S o s para frenar, Y o y para el claxon y U/W o u/w para las luces.'],
      ['Velocidad con PWM', 'ENA y ENB reciben una señal PWM de 30 kHz y 8 bits. Los botones 1 a 4 fijan 110, 160, 210 y 255 de 255, que equivalen a un ciclo de trabajo de 43 %, 63 %, 82 % y 100 %.'],
      ['Seguridad al desconectar', 'Si el teléfono pierde la conexión, el ESP32 espera <b>disconnectTimeout</b> (3 s), detiene los motores, apaga el buzzer y se reinicia para volver a quedar visible.']
    ],
    guide: [
      ['1', 'Batería + a 12V', 'Alimenta los motores y el regulador del L298N.'],
      ['2', 'Batería − a GND', 'Cierra el circuito de potencia en el borne GND del L298N.'],
      ['3', 'GND ESP32 a GND L298N', 'GND común: da a las señales de 3,3 V la misma referencia de 0 V que usa el L298N.'],
      ['4', '5V L298N a VIN ESP32', 'Alimenta el ESP32 desde las baterías. Evita tener el cable USB conectado al mismo tiempo.'],
      ['5', 'GPIO 13 a ENA, GPIO 25 a ENB', 'Velocidad por PWM. Retira los jumpers de ENA y ENB, o el PWM no tendrá efecto.'],
      ['6', 'GPIO 12 a IN1, 14 a IN2, 27 a IN3, 26 a IN4', 'Dirección: IN1 e IN2 mandan al motor A, IN3 e IN4 al motor B.'],
      ['7', 'OUT1 y OUT2 al motor A, OUT3 y OUT4 al motor B', 'Si una rueda gira al revés, intercambia los dos cables de ese motor.'],
      ['8', 'GPIO 23 al buzzer +', 'El claxon se activa en tiempo real con Y y se apaga con y. El buzzer − va a GND.'],
      ['9', 'GPIO 22 a resistencia, luego LED +', 'La resistencia de 220 Ω protege el LED. El cátodo va a GND.']
    ],
    materials: [
      ['ESP32 DevKit V1', 'Placa con Bluetooth Classic'],
      ['Módulo L298N', 'Puente H doble con disipador'],
      ['2 motorreductores', 'Con sus ruedas'],
      ['Chasis de 2 ruedas', 'Con rueda loca'],
      ['2 baterías 18650', 'Cargadas y en serie'],
      ['Porta pilas 2×18650', 'Con cables de alimentación'],
      ['Buzzer activo', 'Suena al recibir tensión'],
      ['LED', 'Indicador luminoso'],
      ['Resistencia de 220 a 330 Ω', 'Limita la corriente del LED'],
      ['Cables Dupont', 'Hembra-hembra y macho-hembra'],
      ['Cable USB', 'Para cargar el código en el ESP32']
    ]
  },
  vmax: {
    title: 'Diagrama V-max (ESP32-C3 Mini + MX1508)',
    lead: 'Cableado interactivo de V-max con ESP32-C3 Mini y puente H MX1508 por BLE (UART 6E400001). Mantén pulsado para enviar ráfagas cada 120 ms y refrescar el watchdog de 400 ms.',
    codeHeading: 'Código del ESP32-C3 Mini (V-max)',
    codeNote: 'Compatible con núcleos ESP32 2.x y 3.x de Arduino; aplica timeout de movimiento de <b>400 ms</b> si dejan de llegar comandos.',
    filename: 'V-max.ino',
    srcId: 'src-vmax',
    statusInit: 'BLE listo como «V-max»: al mantener pulsado envía ráfagas cada 120 ms (watchdog 400 ms).',
    hasAccessories: false,
    hasSpeedPins: false,
    hasWatchdog: true,
    pinsLeft: [['GPIO2', 170], ['GPIO3', 200], ['GPIO4', 230], ['GPIO5', 260], ['GND', 340], ['5V / VIN', 370]],
    pinsDrv: [['IN1', 170], ['IN2', 200], ['IN3', 230], ['IN4', 260]],
    pinsOut: [['OUT1', 176], ['OUT2', 204], ['OUT3', 284], ['OUT4', 312]],
    info: [
      ['Control por BLE (V-max)', 'El ESP32-C3 Mini se anuncia como «V-max» usando el servicio UART BLE. Recibe F, B, L, R para direcciones básicas, H, G, I, J para diagonales y S o s para detener.'],
      ['PWM directo en MX1508', 'A diferencia del L298N con ENA/ENB, el MX1508 recibe PWM directo a 20 kHz en IN1–IN4 (GPIO 2–5). Los niveles 1 a 4 fijan 110, 160, 210 y 255.'],
      ['Watchdog de 400 ms', 'Si la app deja de enviar comandos de movimiento durante más de <b>commandTimeout</b> (400 ms), el firmware detiene los motores automáticamente por seguridad.']
    ],
    guide: [
      ['1', 'Batería + a VM del MX1508', 'Alimenta los motores desde el paquete de baterías (respeta el voltaje máximo del MX1508).'],
      ['2', 'Batería − a GND del MX1508', 'Cierra el circuito de potencia de los motores.'],
      ['3', 'Batería + a IN del MC7805CT, con el capacitor de 100 µF entre IN y GND', 'El regulador baja los 7,4–8,4 V a 5 V y el capacitor filtra el ruido de los motores. Pata + a IN, pata de la franja (−) a GND. Viendo el regulador de frente (lado con texto), los pines son IN, GND y OUT de izquierda a derecha.'],
      ['4', 'GND del MC7805CT a la batería − y al GND del ESP32-C3', 'GND común: el regulador, el ESP32-C3 y el MX1508 deben compartir la misma tierra.'],
      ['5', 'OUT del MC7805CT a 5V / VIN del ESP32-C3, con el capacitor de 10 µF entre OUT y GND', 'Entrega 5 V estables al ESP32-C3 Mini. Pata + a OUT, pata de la franja (−) a GND. No conectes el USB al mismo tiempo que las baterías.'],
      ['6', 'GPIO 2 a IN1, GPIO 3 a IN2', 'Control PWM del motor 1 (adelante/atrás/freno en MX1508).'],
      ['7', 'GPIO 4 a IN3, GPIO 5 a IN4', 'Control PWM del motor 2 (adelante/atrás/freno en MX1508).'],
      ['8', 'OUT1/OUT2 al motor 1, OUT3/OUT4 al motor 2', 'Si un motor gira invertido, intercambia sus dos cables en la salida del MX1508.']
    ],
    materials: [
      ['ESP32-C3 Mini', 'Microcontrolador RISC-V con BLE'],
      ['Módulo MX1508', 'Puente H compacto para PWM directo'],
      ['Motores (p. ej. 1000 RPM)', '2 motores DC para tracción'],
      ['Chasis del robot', 'Estructura y ruedas'],
      ['Baterías 18650', 'Pack de baterías para motores'],
      ['Regulador MC7805CT', 'TO-220, 5 V fijos para el ESP32-C3 Mini'],
      ['Capacitor electrolítico 100 µF', 'Entrada del regulador, mínimo 16 V'],
      ['Capacitor electrolítico 10 µF', 'Salida del regulador, mínimo 10 V'],
      ['Cables y conectores', 'Cableado y tierra común']
    ]
  }
};

let h = '';
[['A', 155, 118], ['B', 299, 262]].forEach(([m, cy, by]) => h += `<text class="t" x="902" y="${by-8}" text-anchor="middle">Motor ${m}</text><rect x="860" y="${by}" width="84" height="74" rx="6" fill="#f1c40f"/><rect x="868" y="${by+10}" width="40" height="54" rx="4" fill="#d9a900"/><circle cx="926" cy="${by+22}" r="5" fill="#8a6d00"/><circle cx="926" cy="${by+52}" r="5" fill="#8a6d00"/><circle cx="860" cy="${by+20}" r="4" fill="#d9b44a"/><circle cx="860" cy="${by+54}" r="4" fill="#d9b44a"/><rect x="944" y="${cy-3}" width="56" height="6" fill="#aab4c2"/><g class="wheel" id="w${m}" style="transform-origin:1000px ${cy}px"><circle cx="1000" cy="${cy}" r="38" fill="#171b21" stroke="#3a4350" stroke-width="3"/><circle cx="1000" cy="${cy}" r="27" fill="none" stroke="#2c3440" stroke-width="7" stroke-dasharray="7 6"/><path d="M1000 ${cy-26}V${cy+26}M974 ${cy}H1026" stroke="#cfd8e3" stroke-width="4"/><circle cx="1000" cy="${cy-30}" r="4" fill="#EA7900"/><circle cx="1000" cy="${cy}" r="7" fill="#cfd8e3"/></g>`);
$('parts').innerHTML = h;

let wr = [];
const svg = $('svg');

function buildWires() {
  $('wires').innerHTML = '';
  const p = PROFILES[profile];
  const on = () => true, W = [];

  if (profile === 'bikot') {
    [['ena', 'GPIO 13', 'ENA', '#ffb703', 'PWM de velocidad del motor A'],
     ['in1', 'GPIO 12', 'IN1', '#3dd6c6', 'Dirección del motor A, junto con IN2'],
     ['in2', 'GPIO 14', 'IN2', '#6aa7ff', 'Dirección del motor A, junto con IN1'],
     ['in3', 'GPIO 27', 'IN3', '#c77dff', 'Dirección del motor B, junto con IN4'],
     ['in4', 'GPIO 26', 'IN4', '#ff6b9a', 'Dirección del motor B, junto con IN3'],
     ['enb', 'GPIO 25', 'ENB', '#9be564', 'PWM de velocidad del motor B']].forEach(([k, a, b, c, t], i) => {
      W.push([`M210 ${150+i*30}C380 ${150+i*30} 370 ${180+i*30} 540 ${180+i*30}`, a, b, c, t, () => S[k] > 0]);
    });
    W.push(['M210 60C280 60 300 40 376 40', 'GPIO 23', 'Buzzer +', '#f72585', 'Claxon: activo con Y, apagado con y', () => S.buz]);
    W.push(['M210 100H270', 'GPIO 22', 'Resistencia 220 Ω', '#ffe066', 'Señal del LED, con la resistencia en serie', () => S.led]);
    W.push(['M320 100H377', 'Resistencia 220 Ω', 'LED (ánodo)', '#ffe066', 'Corriente limitada hacia el LED', () => S.led]);
    W.push(['M272 530C450 530 620 570 620 452', 'Batería +', '12V del L298N', '#ff3b30', 'Alimentación de los motores', on]);
    W.push(['M272 580C520 620 660 600 660 452', 'Batería −', 'GND del L298N', '#aab4c2', 'Retorno de la batería', on]);
    W.push(['M210 350C330 430 660 520 660 452', 'GND del ESP32', 'GND del L298N', '#e9eef5', 'GND común: referencia compartida de 0 V', on]);
    W.push(['M210 380C360 480 700 540 700 452', '5V del L298N', 'VIN del ESP32', '#ff9a76', 'Alimenta el ESP32 desde las baterías', on]);
  } else {
    [['in1', 'GPIO2', 'IN1', '#3dd6c6', 'PWM IN1 del MX1508 (Motor A)'],
     ['in2', 'GPIO3', 'IN2', '#6aa7ff', 'PWM IN2 del MX1508 (Motor A)'],
     ['in3', 'GPIO4', 'IN3', '#c77dff', 'PWM IN3 del MX1508 (Motor B)'],
     ['in4', 'GPIO5', 'IN4', '#ff6b9a', 'PWM IN4 del MX1508 (Motor B)']].forEach(([k, a, b, c, t], i) => {
      W.push([`M210 ${170+i*30}C380 ${170+i*30} 380 ${170+i*30} 550 ${170+i*30}`, a, b, c, t, () => S[k] > 0]);
    });
    W.push(['M272 530H620V396', 'Batería +', 'VM del MX1508', '#ff3b30', 'Alimentación de potencia del MX1508', on]);
    W.push(['M272 580H660V396', 'Batería −', 'GND del MX1508', '#aab4c2', 'Retorno de potencia de la batería', on]);
    W.push(['M430 455H450V530', 'Batería +', 'IN del MC7805CT', '#ff3b30', 'Entrada del regulador: 7,4 V a 8,4 V de la batería, con el capacitor de 100 µF', on]);
    W.push(['M430 435H470V580', 'GND del MC7805CT', 'Batería −', '#e9eef5', 'Pin central del regulador a la tierra común', on]);
    W.push(['M210 340H535V435H470', 'GND ESP32-C3', 'GND del MC7805CT', '#e9eef5', 'GND común entre el ESP32-C3 y el regulador', on]);
    W.push(['M430 415H480V370H210', 'OUT del MC7805CT', '5V / VIN ESP32-C3', '#ff9a76', 'Salida regulada de 5 V con el capacitor de 10 µF, alimenta al ESP32-C3 Mini', on]);
  }

  const drvA = () => profile === 'bikot' ? (S.ena > 0 && S.in1 != S.in2) : (S.in1 > 0 || S.in2 > 0);
  const drvB = () => profile === 'bikot' ? (S.enb > 0 && S.in3 != S.in4) : (S.in3 > 0 || S.in4 > 0);

  [['OUT1', 'A', '#ffd166', 138, drvA], ['OUT2', 'A', '#f4a261', 172, drvA],
   ['OUT3', 'B', '#06d6a0', 282, drvB], ['OUT4', 'B', '#4cc9f0', 316, drvB]].forEach(([n, m, c, ty, f], i) => {
    const sy = p.pinsOut[i][1];
    W.push([`M806 ${sy}C832 ${sy} 834 ${ty} 860 ${ty}`, n, 'Motor ' + m, c, 'Salida de potencia al motor ' + m, f]);
  });

  wr = W.map(([d, a, b, c, t, f]) => {
    const e = document.createElementNS(NS, 'g');
    e.setAttribute('class', 'wire');
    e.setAttribute('tabindex', '0');
    e.style.color = c;
    e.innerHTML = `<path class="hit" d="${d}"/><path class="vis" d="${d}" stroke="${c}"/>`;
    const hl = v => {
      e.classList.toggle('hl', v);
      svg.classList.toggle('dim', v);
      if (v) $('tip').textContent = `${a} a ${b}: ${t}.`;
    };
    e.onmouseenter = e.onfocus = () => hl(true);
    e.onmouseleave = e.onblur = () => hl(false);
    e.addEventListener('pointerdown', () => hl(true));
    $('wires').appendChild(e);
    return [e, f];
  });
}

function renderPins() {
  const p = PROFILES[profile];
  let ph = '';
  p.pinsLeft.forEach(([n, y]) => ph += `<circle cx="${profile === 'bikot' ? 210 : 210}" cy="${y}" r="5" fill="#d9b44a"/><text class="pl" x="198" y="${y+4}" text-anchor="end">${n}</text>`);
  const dx = profile === 'bikot' ? 540 : 550;
  p.pinsDrv.forEach(([n, y]) => ph += `<circle cx="${dx}" cy="${y}" r="5" fill="#d9b44a"/><text class="pl lw" x="${dx+12}" y="${y+4}">${n}</text>`);
  p.pinsOut.forEach(([n, y]) => ph += `<text class="pl lw" x="782" y="${y+4}" text-anchor="end">${n}</text><circle cx="800" cy="${y}" r="5" fill="#cfd8e3"/>`);
  $('pin-layer')?.remove();
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('id', 'pin-layer');
  g.innerHTML = ph;
  $('wires').before(g);
}

function clearHold() {
  if (holdInterval) {
    clearInterval(holdInterval);
    holdInterval = null;
  }
  activeHoldBtn = null;
}

function cmd(c) {
  const sv = v => {
    S.val = v;
    S.ena = S.enb = v;
  };
  if (profile === 'bikot') {
    const m = (a, b, c2, d) => { S.in1 = a; S.in2 = b; S.in3 = c2; S.in4 = d; };
    const mv = { F: [1, 0, 1, 0], B: [0, 1, 0, 1], R: [1, 0, 0, 1], L: [0, 1, 1, 0] };
    if (mv[c]) { sv(S.val); m(...mv[c]); }
    else if ('HGIJ'.includes(c)) {
      sv(S.val);
      const d = { H: [1, 0, 0, 0, 1, 0], G: [0, 0, 1, 0, 0, 1], I: [0, 1, 0, 0, 1, 0], J: [0, 0, 0, 1, 0, 1] }[c];
      m(...d.slice(0, 4));
      S.ena = d[4] * S.val;
      S.enb = d[5] * S.val;
    } else if (c == 'S' || c == 's') { m(0, 0, 0, 0); S.ena = S.enb = 0; }
    else if (c == 'Y') { S.buz = 1; }
    else if (c == 'y') { S.buz = 0; }
    else if (c == 'U' || c == 'W') S.led = 1;
    else if (c == 'u' || c == 'w') S.led = 0;
    else if ('1234'.includes(c)) sv([110, 160, 210, 255][c - 1]);
  } else {
    const v = S.val;
    const out = (a, b, c2, d) => { S.in1 = a; S.in2 = b; S.in3 = c2; S.in4 = d; S.ena = Math.max(a, b); S.enb = Math.max(c2, d); };
    const mapVmax = {
      F: [v, 0, v, 0],
      B: [0, v, 0, v],
      R: [v, 0, 0, v],
      L: [0, v, v, 0],
      G: [v, 0, 0, 0],
      H: [0, 0, v, 0],
      I: [0, v, 0, 0],
      J: [0, 0, 0, v]
    };
    if (mapVmax[c]) {
      out(...mapVmax[c]);
      clearTimeout(watchdogT);
      watchdogT = setTimeout(() => {
        cmd('s');
        render();
        st('Timeout de 400 ms sin ráfaga BLE: StopMotors() ejecutado automáticamente.');
      }, 400);
      st(`RX BLE «${c}» · Watchdog reiniciado (400 ms) · Tramas RX: ${S.txCount}`);
    } else if (c == 'S' || c == 's') {
      clearTimeout(watchdogT);
      out(0, 0, 0, 0);
      st(`RX BLE «${c}» · Motores detenidos (StopMotors).`);
    } else if ('1234'.includes(c)) {
      S.val = [110, 160, 210, 255][c - 1];
      st(`Velocidad actualizada a ${S.val} (${Math.round(S.val / 2.55)} %).`);
    }
  }
}

const send = c => {
  S.last = c;
  S.txCount += 1;
  cmd(c);
  render();
};
const st = t => $('status').textContent = t;

function render() {
  wr.forEach(([e, f]) => e.classList.toggle('on', !!f()));
  if (profile === 'bikot') {
    [['A', S.ena, S.in1, S.in2], ['B', S.enb, S.in3, S.in4]].forEach(([m, en, a, b]) => {
      const w = $('w' + m).style, dir = a == b ? 0 : a ? 1 : -1;
      if (dir && en > 0) {
        w.animationDuration = (.2 + (1 - en / 255) * 1.5) + 's';
        w.animationDirection = dir > 0 ? 'normal' : 'reverse';
        w.animationPlayState = 'running';
      } else {
        w.animationPlayState = 'paused';
      }
    });
  } else {
    [['A', S.in1, S.in2], ['B', S.in3, S.in4]].forEach(([m, a, b]) => {
      const w = $('w' + m).style;
      const pwm = Math.max(a, b);
      const dir = a > 0 && b === 0 ? 1 : b > 0 && a === 0 ? -1 : 0;
      if (dir && pwm > 0) {
        w.animationDuration = (.2 + (1 - pwm / 255) * 1.5) + 's';
        w.animationDirection = dir > 0 ? 'normal' : 'reverse';
        w.animationPlayState = 'running';
      } else {
        w.animationPlayState = 'paused';
      }
    });
  }
  $('led').classList.toggle('lit', !!S.led);
  $('buzring').classList.toggle('lit', !!S.buz);
  $('horn').classList.toggle('act', !!S.buz);
  document.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('act', +b.dataset.v == S.val));
  $('lights').classList.toggle('act', !!S.led);

  const chipList = profile === 'bikot'
    ? [['ENA', S.ena], ['IN1', S.in1], ['IN2', S.in2], ['IN3', S.in3], ['IN4', S.in4], ['ENB', S.enb], ['Buzzer', S.buz], ['LED', S.led]]
    : [['IN1(PWM)', S.in1], ['IN2(PWM)', S.in2], ['IN3(PWM)', S.in3], ['IN4(PWM)', S.in4]];

  const extra = profile === 'vmax'
    ? `<span class="chip">Ráfaga BLE: ${activeHoldBtn ? '120 ms' : 'inactiva'}</span><span class="chip">RX: ${S.txCount}</span>`
    : '';

  $('chips').innerHTML = chipList.map(([n, v]) => `<span class="chip${v ? ' on' : ''}">${n} ${v}</span>`).join('')
    + `<span class="chip">Último comando: ${S.last}</span>`
    + `<span class="chip">valSpeed ${S.val} (${Math.round(S.val / 2.55)} %)</span>`
    + extra;
}

function renderMaterials() {
  const M = PROFILES[profile].materials;
  const key = 'bikotMats_' + profile;
  let sv = {};
  try { sv = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) {}
  $('mats').innerHTML = M.map(([n, d], i) => `<label><input type="checkbox" data-i="${i}"${sv[i] ? ' checked' : ''}><span><b>${n}</b><small>${d}</small></span></label>`).join('');
  const prog = () => {
    const n = document.querySelectorAll('#mats input:checked').length;
    $('pb').style.width = n / M.length * 100 + '%';
    $('pt').textContent = `${n} de ${M.length} componentes listos`;
  };
  $('mats').onchange = e => {
    sv[e.target.dataset.i] = e.target.checked;
    try { localStorage.setItem(key, JSON.stringify(sv)); } catch (x) {}
    prog();
  };
  prog();
}

function highlightCode() {
  const src = $(PROFILES[profile].srcId).textContent.trim();
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  $('code').innerHTML = esc(src).replace(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(^#.*$)|\b(\d+)\b|\b(const|void|int|bool|char|unsigned|long|if|else|while|switch|case|break|continue|true|false|default|class|public|override|volatile|size_t|uint8_t)\b|\b([A-Za-z_]\w*)(?=\()/gm, (m, s, p, n, k, f) => `<i class="${s ? 's' : p ? 'p' : n ? 'n' : k ? 'k' : 'f'}">${m}</i>`);
  return src;
}

let currentCodeText = '';

function applyProfile(nextProfile) {
  clearHold();
  clearTimeout(watchdogT);
  document.querySelectorAll('#pad button.down').forEach(b => b.classList.remove('down'));
  profile = nextProfile;
  Object.assign(S, { ena: 0, in1: 0, in2: 0, in3: 0, in4: 0, enb: 0, buz: 0, led: 0, val: 255, last: 'ninguno', txCount: 0 });

  const p = PROFILES[profile];
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('act', b.dataset.profile === profile));
  $('page-title').textContent = p.title;
  $('page-lead').textContent = p.lead;
  $('code-heading').textContent = p.codeHeading;
  $('code-note').innerHTML = p.codeNote;
  $('code-filename').textContent = p.filename;

  $('mcu-bikot').style.display = profile === 'bikot' ? '' : 'none';
  $('mcu-vmax').style.display = profile === 'vmax' ? '' : 'none';
  $('drv-l298n').style.display = profile === 'bikot' ? '' : 'none';
  $('drv-mx1508').style.display = profile === 'vmax' ? '' : 'none';
  $('acc-bikot').style.display = p.hasAccessories ? '' : 'none';
  $('acc-vmax').style.display = profile === 'vmax' ? '' : 'none';
  $('acc-vmax-top').style.display = profile === 'vmax' ? '' : 'none';

  $('horn').disabled = !p.hasAccessories;
  $('lights').disabled = !p.hasAccessories;

  $('info-cards').innerHTML = p.info.map(([h3, txt]) => `<div class="card"><h3>${h3}</h3><p>${txt}</p></div>`).join('');
  $('guide-body').innerHTML = p.guide.map(([step, conn, why]) => `<tr><td>${step}</td><td>${conn}</td><td>${why}</td></tr>`).join('');

  renderPins();
  buildWires();
  renderMaterials();
  currentCodeText = highlightCode();
  st(p.statusInit);
  render();
}

document.querySelectorAll('.mode-btn').forEach(b => {
  b.addEventListener('click', () => applyProfile(b.dataset.profile));
});

function startPress(b, c, hold) {
  if (b.classList.contains('down')) return;
  b.classList.add('down');
  send(c);
  if (hold && profile === 'vmax') {
    clearHold();
    activeHoldBtn = b;
    holdInterval = setInterval(() => {
      if (profile !== 'vmax' || !b.classList.contains('down')) {
        clearHold();
        return;
      }
      send(c);
    }, 120);
  }
}

function endPress(b, hold) {
  if (!b.classList.contains('down')) return;
  b.classList.remove('down');
  if (activeHoldBtn === b) {
    clearHold();
  }
  if (hold) {
    if (profile === 'vmax') {
      st('Botón liberado: sin ráfaga BLE, el watchdog de 400 ms detendrá los motores si no llega «s».');
    } else {
      send('s');
    }
  }
}

document.querySelectorAll('#pad button[data-c]').forEach(b => {
  const c = b.dataset.c, hold = 'FBLRHGIJ'.includes(c);
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (hold) b.setPointerCapture(e.pointerId);
    startPress(b, c, hold);
  });
  const up = () => endPress(b, hold);
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
  b.addEventListener('keydown', e => {
    if ((e.key == ' ' || e.key == 'Enter') && !e.repeat) {
      e.preventDefault();
      startPress(b, c, hold);
    }
  });
  b.addEventListener('keyup', e => {
    if (e.key == ' ' || e.key == 'Enter') up();
  });
});

document.querySelectorAll('.seg button[data-c]').forEach(b => {
  b.addEventListener('click', () => send(b.dataset.c));
});

const hornBtn = $('horn');
hornBtn.addEventListener('pointerdown', e => { if (hornBtn.disabled) return; e.preventDefault(); hornBtn.classList.add('down'); hornBtn.setPointerCapture(e.pointerId); send('Y'); });
const hornUp = () => { if (hornBtn.classList.contains('down')) { hornBtn.classList.remove('down'); send('y'); } };
hornBtn.addEventListener('pointerup', hornUp);
hornBtn.addEventListener('pointercancel', hornUp);
hornBtn.addEventListener('keydown', e => { if (!hornBtn.disabled && (e.key == ' ' || e.key == 'Enter') && !e.repeat) { e.preventDefault(); hornBtn.classList.add('down'); send('Y'); } });
hornBtn.addEventListener('keyup', e => { if (e.key == ' ' || e.key == 'Enter') hornUp(); });

$('lights').onclick = () => { if (!$('lights').disabled) send(S.led ? 'u' : 'U'); };
document.addEventListener('pointerdown', e => { if (!e.target.closest('.wire')) { svg.classList.remove('dim'); wr.forEach(([w]) => w.classList.remove('hl')); } });

$('copy').onclick = async () => {
  let ok = false;
  try { await navigator.clipboard.writeText(currentCodeText); ok = true; } catch (e) {
    const t = document.createElement('textarea');
    t.value = currentCodeText;
    document.body.appendChild(t);
    t.select();
    try { ok = document.execCommand('copy'); } catch (x) {}
    t.remove();
  }
  const b = $('copy');
  b.textContent = ok ? 'Código copiado' : 'No se pudo copiar';
  b.classList.toggle('done', ok);
  setTimeout(() => { b.textContent = 'Copiar código'; b.classList.remove('done'); }, 2200);
};

applyProfile('bikot');
