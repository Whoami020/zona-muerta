import type { BossType, MapId } from './types.ts';

export type CinematicSceneId =
  | 'city_alarm'
  | 'police_crash'
  | 'squad_ready'
  | 'plaza_storm'
  | 'fountain_horde'
  | 'boss_titan'
  | 'plaza_escape'
  | 'metro_descent'
  | 'metro_train'
  | 'boss_cyborg'
  | 'metro_breakout'
  | 'hospital_exterior'
  | 'hospital_corridor'
  | 'boss_plague'
  | 'serum_recovery'
  | 'forest_fog'
  | 'cabin_radio'
  | 'boss_necro'
  | 'forest_clearing'
  | 'lab_airlock'
  | 'bio_breach'
  | 'boss_acid'
  | 'lab_meltdown'
  | 'port_storm'
  | 'container_standoff'
  | 'boss_void'
  | 'heli_approach'
  | 'heli_escape'
  | 'dawn_city'
  | 'radio_cliffhanger';

export type PortraitId =
  | 'commander'
  | 'doctor'
  | 'tech'
  | 'pilot'
  | 'radio'
  | 'player'
  | 'boss'
  | 'narrator';

export type CinematicWeather = 'none' | 'rain' | 'storm' | 'fog' | 'acid' | 'embers' | 'spores' | 'snow';

export type CinematicMood = 'tense' | 'horror' | 'action' | 'heroic' | 'mystery' | 'tragic';

export interface CinematicShot {
  scene: CinematicSceneId;
  title?: string;
  speaker: string;
  speakerColor: string;
  portrait: PortraitId;
  text: string;
  mood: CinematicMood;
  weather: CinematicWeather;
  mapId?: MapId;
  bossType?: BossType;
  flashColor?: string;
  shake?: boolean;
  durationSec: number;
  voicePitch?: number;
}

export interface CinematicDef {
  id: string;
  title: string;
  subtitle: string;
  chapterId: number | null; // null for prologue / finale
  kind: 'prologue' | 'intro' | 'boss' | 'outro' | 'finale';
  mapId: MapId;
  thumbnailScene: CinematicSceneId;
  shots: CinematicShot[];
}

export interface CampaignChapter {
  id: number;
  roman: string;
  title: string;
  subtitle: string;
  synopsis: string;
  mapId: MapId;
  waves: number;
  bossType: BossType;
  bossWave: number;
  hasExtraction: boolean;
  rewardPoints: number;
  accentColor: string;
  introCinematicId: string;
  bossCinematicId: string;
  outroCinematicId: string;
  thumbnailScene: CinematicSceneId;
}

export const CAMPAIGN_CHAPTERS: CampaignChapter[] = [
  {
    id: 1,
    roman: 'I',
    title: 'Noche Cero',
    subtitle: 'Plaza Central',
    synopsis: 'Las sirenas no se detienen. Resiste el primer brote bajo la tormenta eléctrica y abre paso hacia el metro.',
    mapId: 'plaza',
    waves: 3,
    bossType: 'titan',
    bossWave: 3,
    hasExtraction: false,
    rewardPoints: 1200,
    accentColor: '#f59e0b',
    introCinematicId: 'ch1_intro',
    bossCinematicId: 'ch1_boss',
    outroCinematicId: 'ch1_outro',
    thumbnailScene: 'plaza_storm',
  },
  {
    id: 2,
    roman: 'II',
    title: 'La Última Línea',
    subtitle: 'Estación Metro',
    synopsis: 'Con las avenidas bloqueadas, la única ruta al Hospital Central cruza los túneles oscuros del metro subterráneo.',
    mapId: 'metro',
    waves: 3,
    bossType: 'cyborg',
    bossWave: 3,
    hasExtraction: false,
    rewardPoints: 1600,
    accentColor: '#38bdf8',
    introCinematicId: 'ch2_intro',
    bossCinematicId: 'ch2_boss',
    outroCinematicId: 'ch2_outro',
    thumbnailScene: 'metro_train',
  },
  {
    id: 3,
    roman: 'III',
    title: 'Zona de Cuarentena',
    subtitle: 'Hospital Central',
    synopsis: 'La Dra. Serrano dejó el suero antiviral en Urgencias. Sobrevive al contagio antes de que el Doctor Plaga te alcance.',
    mapId: 'hospital',
    waves: 3,
    bossType: 'plague_doctor',
    bossWave: 3,
    hasExtraction: false,
    rewardPoints: 2000,
    accentColor: '#2dd4bf',
    introCinematicId: 'ch3_intro',
    bossCinematicId: 'ch3_boss',
    outroCinematicId: 'ch3_outro',
    thumbnailScene: 'hospital_corridor',
  },
  {
    id: 4,
    roman: 'IV',
    title: 'Sendero de Ceniza',
    subtitle: 'Bosque Maldito',
    synopsis: 'Una señal de radio imposible proviene de una cabaña perdida en la niebla. Algo oscuro está levantando a los muertos.',
    mapId: 'bosque',
    waves: 3,
    bossType: 'necromancer',
    bossWave: 3,
    hasExtraction: false,
    rewardPoints: 2500,
    accentColor: '#a855f7',
    introCinematicId: 'ch4_intro',
    bossCinematicId: 'ch4_boss',
    outroCinematicId: 'ch4_outro',
    thumbnailScene: 'cabin_radio',
  },
  {
    id: 5,
    roman: 'V',
    title: 'Proyecto Bio-X',
    subtitle: 'Laboratorio Bio-X',
    synopsis: 'Infiltración total en el complejo subterráneo donde nació el patógeno Omega. Destruye a la Reina Ácida y extrae los datos.',
    mapId: 'laboratorio',
    waves: 4,
    bossType: 'acid_queen',
    bossWave: 4,
    hasExtraction: false,
    rewardPoints: 3200,
    accentColor: '#a3e635',
    introCinematicId: 'ch5_intro',
    bossCinematicId: 'ch5_boss',
    outroCinematicId: 'ch5_outro',
    thumbnailScene: 'bio_breach',
  },
  {
    id: 6,
    roman: 'VI',
    title: 'Amanecer Rojo',
    subtitle: 'Puerto de Carga',
    synopsis: 'El último helicóptero espera en el muelle bajo una tormenta brutal. Derrota al Señor del Vacío y logra la evacuación final.',
    mapId: 'puerto',
    waves: 4,
    bossType: 'void_overlord',
    bossWave: 4,
    hasExtraction: true,
    rewardPoints: 5000,
    accentColor: '#e879f9',
    introCinematicId: 'ch6_intro',
    bossCinematicId: 'ch6_boss',
    outroCinematicId: 'ch6_outro',
    thumbnailScene: 'heli_approach',
  },
];

export const CAMPAIGN_CHAPTERS_BY_ID: Record<number, CampaignChapter> = Object.fromEntries(
  CAMPAIGN_CHAPTERS.map((c) => [c.id, c])
);

export const CAMPAIGN_CINEMATICS: CinematicDef[] = [
  // ================= PRÓLOGO GLOBAL =================
  {
    id: 'prologue',
    title: 'Prólogo: El Colapso',
    subtitle: 'Transmisión de emergencia · 23:47',
    chapterId: null,
    kind: 'prologue',
    mapId: 'plaza',
    thumbnailScene: 'city_alarm',
    shots: [
      {
        scene: 'city_alarm',
        title: 'ZONA MUERTA',
        speaker: 'NARRADOR',
        speakerColor: '#fbbf24',
        portrait: 'narrator',
        text: '23:47 horas. En menos de tres días, el patógeno Bio-X apagó las luces de toda la metrópolis.',
        mood: 'horror',
        weather: 'rain',
        mapId: 'plaza',
        durationSec: 6.2,
        voicePitch: 0.72,
      },
      {
        scene: 'police_crash',
        speaker: 'COM. VALENCIA',
        speakerColor: '#f59e0b',
        portrait: 'commander',
        text: '¡Perímetros caídos! Todas las patrullas perdieron contacto en la Avenida Central. Esto ya no es un motín...',
        mood: 'tense',
        weather: 'storm',
        mapId: 'plaza',
        flashColor: '#e0f2fe',
        shake: true,
        durationSec: 6.4,
        voicePitch: 0.88,
      },
      {
        scene: 'squad_ready',
        speaker: 'SUPERVIVIENTE',
        speakerColor: '#4ade80',
        portrait: 'player',
        text: 'Si nadie viene a rescatarnos, nos abriremos paso hasta el puerto. Carguen armas... la noche apenas empieza.',
        mood: 'heroic',
        weather: 'rain',
        mapId: 'plaza',
        durationSec: 6.2,
        voicePitch: 1.0,
      },
    ],
  },

  // ================= CAPÍTULO I — PLAZA CENTRAL =================
  {
    id: 'ch1_intro',
    title: 'Cap. I · Noche Cero',
    subtitle: 'Plaza Central · 00:12',
    chapterId: 1,
    kind: 'intro',
    mapId: 'plaza',
    thumbnailScene: 'plaza_storm',
    shots: [
      {
        scene: 'plaza_storm',
        title: 'CAPÍTULO I: NOCHE CERO',
        speaker: 'COM. VALENCIA',
        speakerColor: '#f59e0b',
        portrait: 'commander',
        text: 'La Plaza Central está completamente aislada. La tormenta cubre el ruido de sus pasos... ¡mantengan la vista en las esquinas!',
        mood: 'tense',
        weather: 'storm',
        mapId: 'plaza',
        flashColor: '#e0f2fe',
        durationSec: 6.0,
        voicePitch: 0.88,
      },
      {
        scene: 'fountain_horde',
        speaker: 'TÉC. KOVACS',
        speakerColor: '#38bdf8',
        portrait: 'tech',
        text: 'El radar marca decenas de señales alrededor de la fuente. Usen las barricadas y la caja de suministros.',
        mood: 'action',
        weather: 'rain',
        mapId: 'plaza',
        shake: true,
        durationSec: 5.8,
        voicePitch: 1.12,
      },
    ],
  },
  {
    id: 'ch1_boss',
    title: 'Amenaza: Carnicero Titán',
    subtitle: 'Plaza Central · Oleada final',
    chapterId: 1,
    kind: 'boss',
    mapId: 'plaza',
    thumbnailScene: 'boss_titan',
    shots: [
      {
        scene: 'boss_titan',
        title: '¡JEFE DETECTADO!',
        speaker: 'CARNICERO TITÁN',
        speakerColor: '#ef4444',
        portrait: 'boss',
        text: 'Un rugido hace temblar el asfalto mojado. Las patrullas salen volando mientras el Carnicero Titán entra en la plaza.',
        mood: 'horror',
        weather: 'storm',
        mapId: 'plaza',
        bossType: 'titan',
        flashColor: '#fca5a5',
        shake: true,
        durationSec: 5.2,
        voicePitch: 0.55,
      },
      {
        scene: 'squad_ready',
        speaker: 'COM. VALENCIA',
        speakerColor: '#f59e0b',
        portrait: 'commander',
        text: '¡Concentren el fuego y no dejen que se acerque! ¡Si cae ese coloso, podremos bajar al metro!',
        mood: 'action',
        weather: 'rain',
        mapId: 'plaza',
        durationSec: 4.8,
        voicePitch: 0.88,
      },
    ],
  },
  {
    id: 'ch1_outro',
    title: 'Huida bajo la lluvia',
    subtitle: 'Fin del Capítulo I',
    chapterId: 1,
    kind: 'outro',
    mapId: 'plaza',
    thumbnailScene: 'plaza_escape',
    shots: [
      {
        scene: 'plaza_escape',
        speaker: 'TÉC. KOVACS',
        speakerColor: '#38bdf8',
        portrait: 'tech',
        text: 'El Titán cayó... pero la horda principal acaba de rodear el perímetro norte. ¡Las puertas del metro están abiertas!',
        mood: 'heroic',
        weather: 'rain',
        mapId: 'plaza',
        durationSec: 5.6,
        voicePitch: 1.12,
      },
      {
        scene: 'metro_descent',
        speaker: 'SUPERVIVIENTE',
        speakerColor: '#4ade80',
        portrait: 'player',
        text: 'Bajemos por las escaleras de servicio antes de que nos alcancen. Destino: Estación Metro.',
        mood: 'tense',
        weather: 'fog',
        mapId: 'metro',
        durationSec: 5.2,
        voicePitch: 1.0,
      },
    ],
  },

  // ================= CAPÍTULO II — ESTACIÓN METRO =================
  {
    id: 'ch2_intro',
    title: 'Cap. II · La Última Línea',
    subtitle: 'Estación Metro · 01:05',
    chapterId: 2,
    kind: 'intro',
    mapId: 'metro',
    thumbnailScene: 'metro_train',
    shots: [
      {
        scene: 'metro_descent',
        title: 'CAPÍTULO II: LA ÚLTIMA LÍNEA',
        speaker: 'NARRADOR',
        speakerColor: '#38bdf8',
        portrait: 'narrator',
        text: 'Bajo tierra el aire huele a óxido y ozono. Las luces fluorescentes parpadean sobre los vagones detenidos.',
        mood: 'mystery',
        weather: 'fog',
        mapId: 'metro',
        durationSec: 5.8,
        voicePitch: 0.72,
      },
      {
        scene: 'metro_train',
        speaker: 'COM. VALENCIA',
        speakerColor: '#f59e0b',
        portrait: 'commander',
        text: 'El convoy de evacuación nunca salió del andén. ¡Cuidado con los corredores, aquí se mueven el doble de rápido!',
        mood: 'tense',
        weather: 'spores',
        mapId: 'metro',
        shake: true,
        durationSec: 5.8,
        voicePitch: 0.88,
      },
    ],
  },
  {
    id: 'ch2_boss',
    title: 'Amenaza: Coloso Cibernético',
    subtitle: 'Estación Metro · Oleada final',
    chapterId: 2,
    kind: 'boss',
    mapId: 'metro',
    thumbnailScene: 'boss_cyborg',
    shots: [
      {
        scene: 'boss_cyborg',
        title: '¡JEFE DETECTADO!',
        speaker: 'COLOSO CIBERNÉTICO',
        speakerColor: '#f43f5e',
        portrait: 'boss',
        text: 'Un visor rojo atraviesa la neblina del túnel. Una unidad antidisturbios infectada ha reactivado sus cañones de plasma.',
        mood: 'horror',
        weather: 'fog',
        mapId: 'metro',
        bossType: 'cyborg',
        flashColor: '#fda4af',
        shake: true,
        durationSec: 5.4,
        voicePitch: 0.62,
      },
      {
        scene: 'metro_train',
        speaker: 'TÉC. KOVACS',
        speakerColor: '#38bdf8',
        portrait: 'tech',
        text: '¡Úsenlos vagones como cobertura! Sus ráfagas de energía atraviesan el andén en abanico.',
        mood: 'action',
        weather: 'none',
        mapId: 'metro',
        durationSec: 4.8,
        voicePitch: 1.12,
      },
    ],
  },
  {
    id: 'ch2_outro',
    title: 'Salida a Urgencias',
    subtitle: 'Fin del Capítulo II',
    chapterId: 2,
    kind: 'outro',
    mapId: 'metro',
    thumbnailScene: 'metro_breakout',
    shots: [
      {
        scene: 'metro_breakout',
        speaker: 'RADIO BIO-X',
        speakerColor: '#2dd4bf',
        portrait: 'radio',
        text: '...señal detectada... Dra. Serrano en Hospital Central... tengo la fórmula del suero... ¿alguien copia?...',
        mood: 'mystery',
        weather: 'spores',
        mapId: 'metro',
        durationSec: 5.6,
        voicePitch: 1.25,
      },
      {
        scene: 'hospital_exterior',
        speaker: 'COM. VALENCIA',
        speakerColor: '#f59e0b',
        portrait: 'commander',
        text: '¡La escucharon! Si ese suero existe, puede salvarnos. Subamos por el acceso de Urgencias.',
        mood: 'heroic',
        weather: 'fog',
        mapId: 'hospital',
        durationSec: 5.2,
        voicePitch: 0.88,
      },
    ],
  },

  // ================= CAPÍTULO III — HOSPITAL CENTRAL =================
  {
    id: 'ch3_intro',
    title: 'Cap. III · Zona de Cuarentena',
    subtitle: 'Hospital Central · 01:48',
    chapterId: 3,
    kind: 'intro',
    mapId: 'hospital',
    thumbnailScene: 'hospital_corridor',
    shots: [
      {
        scene: 'hospital_exterior',
        title: 'CAPÍTULO III: ZONA DE CUARENTENA',
        speaker: 'DRA. SERRANO',
        speakerColor: '#2dd4bf',
        portrait: 'doctor',
        text: 'Estaba a punto de perder la esperanza... Sellé el ala de cuarentena, pero el gas tóxico ya filtró los pasillos.',
        mood: 'tragic',
        weather: 'fog',
        mapId: 'hospital',
        durationSec: 5.8,
        voicePitch: 1.22,
      },
      {
        scene: 'hospital_corridor',
        speaker: 'DRA. SERRANO',
        speakerColor: '#2dd4bf',
        portrait: 'doctor',
        text: 'Los escupidores llenaron toda la planta baja. Mantengan la posición mientras descifro la cerradura del laboratorio.',
        mood: 'tense',
        weather: 'spores',
        mapId: 'hospital',
        flashColor: '#99f6e4',
        durationSec: 5.8,
        voicePitch: 1.22,
      },
    ],
  },
  {
    id: 'ch3_boss',
    title: 'Amenaza: Doctor Plaga',
    subtitle: 'Hospital Central · Oleada final',
    chapterId: 3,
    kind: 'boss',
    mapId: 'hospital',
    thumbnailScene: 'boss_plague',
    shots: [
      {
        scene: 'boss_plague',
        title: '¡JEFE DETECTADO!',
        speaker: 'DOCTOR PLAGA',
        speakerColor: '#2dd4bf',
        portrait: 'boss',
        text: 'Entre la niebla estéril emerge una silueta con máscara de cuervo. El antiguo director de virología ahora propaga la plaga.',
        mood: 'horror',
        weather: 'spores',
        mapId: 'hospital',
        bossType: 'plague_doctor',
        flashColor: '#5eead4',
        shake: true,
        durationSec: 5.6,
        voicePitch: 0.66,
      },
      {
        scene: 'hospital_corridor',
        speaker: 'DRA. SERRANO',
        speakerColor: '#2dd4bf',
        portrait: 'doctor',
        text: '¡No toquen sus charcos verdes! ¡Disparen a distancia y acaben con esa pesadilla!',
        mood: 'action',
        weather: 'spores',
        mapId: 'hospital',
        durationSec: 4.8,
        voicePitch: 1.22,
      },
    ],
  },
  {
    id: 'ch3_outro',
    title: 'El suero incompleto',
    subtitle: 'Fin del Capítulo III',
    chapterId: 3,
    kind: 'outro',
    mapId: 'hospital',
    thumbnailScene: 'serum_recovery',
    shots: [
      {
        scene: 'serum_recovery',
        speaker: 'DRA. SERRANO',
        speakerColor: '#2dd4bf',
        portrait: 'doctor',
        text: 'Recuperé las muestras... pero el código fuente del virus no nació aquí. Las coordenadas apuntan al viejo bosque del norte.',
        mood: 'mystery',
        weather: 'fog',
        mapId: 'hospital',
        durationSec: 6.0,
        voicePitch: 1.22,
      },
      {
        scene: 'forest_fog',
        speaker: 'SUPERVIVIENTE',
        speakerColor: '#4ade80',
        portrait: 'player',
        text: '¿Una instalación escondida entre los pinos? No nos queda opción. Vamos a averiguar quién empezó todo esto.',
        mood: 'tense',
        weather: 'fog',
        mapId: 'bosque',
        durationSec: 5.2,
        voicePitch: 1.0,
      },
    ],
  },

  // ================= CAPÍTULO IV — BOSQUE MALDITO =================
  {
    id: 'ch4_intro',
    title: 'Cap. IV · Sendero de Ceniza',
    subtitle: 'Bosque Maldito · 02:34',
    chapterId: 4,
    kind: 'intro',
    mapId: 'bosque',
    thumbnailScene: 'forest_fog',
    shots: [
      {
        scene: 'forest_fog',
        title: 'CAPÍTULO IV: SENDERO DE CENIZA',
        speaker: 'NARRADOR',
        speakerColor: '#a855f7',
        portrait: 'narrator',
        text: 'La niebla espesa devora la luz de las linternas. Truenos verdes parten el cielo sobre los pinos antiguos.',
        mood: 'horror',
        weather: 'storm',
        mapId: 'bosque',
        flashColor: '#dcfce7',
        durationSec: 6.0,
        voicePitch: 0.72,
      },
      {
        scene: 'cabin_radio',
        speaker: 'TÉC. KOVACS',
        speakerColor: '#38bdf8',
        portrait: 'tech',
        text: 'Esa cabaña central oculta un repetidor militar... y alguien lleva horas transmitiendo un cántico perturbador.',
        mood: 'mystery',
        weather: 'fog',
        mapId: 'bosque',
        durationSec: 5.8,
        voicePitch: 1.12,
      },
    ],
  },
  {
    id: 'ch4_boss',
    title: 'Amenaza: Necro-Invocador',
    subtitle: 'Bosque Maldito · Oleada final',
    chapterId: 4,
    kind: 'boss',
    mapId: 'bosque',
    thumbnailScene: 'boss_necro',
    shots: [
      {
        scene: 'boss_necro',
        title: '¡JEFE DETECTADO!',
        speaker: 'NECRO-INVOCADOR',
        speakerColor: '#c084fc',
        portrait: 'boss',
        text: 'Runas violetas arden sobre la tierra húmeda. El Necro-Invocador alza los brazos y los caídos vuelven a levantarse.',
        mood: 'horror',
        weather: 'storm',
        mapId: 'bosque',
        bossType: 'necromancer',
        flashColor: '#d8b4fe',
        shake: true,
        durationSec: 5.6,
        voicePitch: 0.58,
      },
      {
        scene: 'cabin_radio',
        speaker: 'COM. VALENCIA',
        speakerColor: '#f59e0b',
        portrait: 'commander',
        text: '¡No pierdan tiempo con sus siervos si tienen tiro limpio! ¡Derríbenlo antes de que nos rodeen!',
        mood: 'action',
        weather: 'fog',
        mapId: 'bosque',
        durationSec: 4.8,
        voicePitch: 0.88,
      },
    ],
  },
  {
    id: 'ch4_outro',
    title: 'La escotilla secreta',
    subtitle: 'Fin del Capítulo IV',
    chapterId: 4,
    kind: 'outro',
    mapId: 'bosque',
    thumbnailScene: 'forest_clearing',
    shots: [
      {
        scene: 'forest_clearing',
        speaker: 'DRA. SERRANO',
        speakerColor: '#2dd4bf',
        portrait: 'doctor',
        text: '¡Miren debajo de la cabaña! Hay un ascensor industrial con el logotipo Bio-X. Toda la mutación nació aquí abajo.',
        mood: 'mystery',
        weather: 'spores',
        mapId: 'bosque',
        durationSec: 5.8,
        voicePitch: 1.22,
      },
      {
        scene: 'lab_airlock',
        speaker: 'SUPERVIVIENTE',
        speakerColor: '#4ade80',
        portrait: 'player',
        text: 'Si destruimos el núcleo de contención, se acaba la pesadilla. Abran la compuerta.',
        mood: 'heroic',
        weather: 'none',
        mapId: 'laboratorio',
        durationSec: 5.2,
        voicePitch: 1.0,
      },
    ],
  },

  // ================= CAPÍTULO V — LABORATORIO BIO-X =================
  {
    id: 'ch5_intro',
    title: 'Cap. V · Proyecto Bio-X',
    subtitle: 'Laboratorio Bio-X · 03:21',
    chapterId: 5,
    kind: 'intro',
    mapId: 'laboratorio',
    thumbnailScene: 'bio_breach',
    shots: [
      {
        scene: 'lab_airlock',
        title: 'CAPÍTULO V: PROYECTO BIO-X',
        speaker: 'RADIO BIO-X',
        speakerColor: '#ef4444',
        portrait: 'radio',
        text: 'ALERTA NIVEL OMEGA. Brecha biológica detectada en los tanques 1 a 5. Protocolo de purga automática activado.',
        mood: 'tense',
        weather: 'none',
        mapId: 'laboratorio',
        flashColor: '#fca5a5',
        durationSec: 5.6,
        voicePitch: 1.3,
      },
      {
        scene: 'bio_breach',
        speaker: 'TÉC. KOVACS',
        speakerColor: '#38bdf8',
        portrait: 'tech',
        text: 'Los tanques criogénicos reventaron. El aire es corrosivo... ¡no dejen que los ácidos bloqueen el centro!',
        mood: 'horror',
        weather: 'acid',
        mapId: 'laboratorio',
        shake: true,
        durationSec: 5.8,
        voicePitch: 1.12,
      },
    ],
  },
  {
    id: 'ch5_boss',
    title: 'Amenaza: Reina Ácida',
    subtitle: 'Laboratorio Bio-X · Oleada final',
    chapterId: 5,
    kind: 'boss',
    mapId: 'laboratorio',
    thumbnailScene: 'boss_acid',
    shots: [
      {
        scene: 'boss_acid',
        title: '¡JEFE DETECTADO!',
        speaker: 'REINA ÁCIDA',
        speakerColor: '#a3e635',
        portrait: 'boss',
        text: 'El cristal del tanque principal estalla. La Reina Ácida, el espécimen cero, ruge y desata ráfagas corrosivas en círculo.',
        mood: 'horror',
        weather: 'acid',
        mapId: 'laboratorio',
        bossType: 'acid_queen',
        flashColor: '#d9f99d',
        shake: true,
        durationSec: 5.6,
        voicePitch: 0.78,
      },
      {
        scene: 'bio_breach',
        speaker: 'DRA. SERRANO',
        speakerColor: '#2dd4bf',
        portrait: 'doctor',
        text: '¡Esquiven el anillo verde y acaben con ella antes de que el reactor sobrecargue toda la base!',
        mood: 'action',
        weather: 'acid',
        mapId: 'laboratorio',
        durationSec: 4.8,
        voicePitch: 1.22,
      },
    ],
  },
  {
    id: 'ch5_outro',
    title: 'Cuenta atrás en Bio-X',
    subtitle: 'Fin del Capítulo V',
    chapterId: 5,
    kind: 'outro',
    mapId: 'laboratorio',
    thumbnailScene: 'lab_meltdown',
    shots: [
      {
        scene: 'lab_meltdown',
        speaker: 'RADIO BIO-X',
        speakerColor: '#ef4444',
        portrait: 'radio',
        text: 'Reactor crítico. Detonación térmica en seis minutos. Evacúen la zona de exclusión de inmediato.',
        mood: 'action',
        weather: 'embers',
        mapId: 'laboratorio',
        flashColor: '#fb923c',
        shake: true,
        durationSec: 5.6,
        voicePitch: 1.28,
      },
      {
        scene: 'port_storm',
        speaker: 'PILOTO ÁGUILA',
        speakerColor: '#fde047',
        portrait: 'pilot',
        text: '¡Aquí Águila 1! Vemos las explosiones desde la costa. Los espero en el helipuerto del Puerto de Carga. ¡Corran!',
        mood: 'heroic',
        weather: 'storm',
        mapId: 'puerto',
        durationSec: 5.8,
        voicePitch: 0.96,
      },
    ],
  },

  // ================= CAPÍTULO VI — PUERTO DE CARGA =================
  {
    id: 'ch6_intro',
    title: 'Cap. VI · Amanecer Rojo',
    subtitle: 'Puerto de Carga · 04:55',
    chapterId: 6,
    kind: 'intro',
    mapId: 'puerto',
    thumbnailScene: 'port_storm',
    shots: [
      {
        scene: 'port_storm',
        title: 'CAPÍTULO VI: AMANECER ROJO',
        speaker: 'PILOTO ÁGUILA',
        speakerColor: '#fde047',
        portrait: 'pilot',
        text: 'El viento costero está al límite. Necesito que despejen el muelle antes de poder bajar a la zona H.',
        mood: 'tense',
        weather: 'storm',
        mapId: 'puerto',
        flashColor: '#bae6fd',
        durationSec: 5.8,
        voicePitch: 0.96,
      },
      {
        scene: 'container_standoff',
        speaker: 'COM. VALENCIA',
        speakerColor: '#f59e0b',
        portrait: 'commander',
        text: 'Esta es la última batalla. ¡Gasten cada bala, cada torreta y cada granada! ¡Hoy salimos con vida!',
        mood: 'heroic',
        weather: 'rain',
        mapId: 'puerto',
        durationSec: 5.8,
        voicePitch: 0.88,
      },
    ],
  },
  {
    id: 'ch6_boss',
    title: 'Amenaza: Señor del Vacío',
    subtitle: 'Puerto de Carga · Batalla final',
    chapterId: 6,
    kind: 'boss',
    mapId: 'puerto',
    thumbnailScene: 'boss_void',
    shots: [
      {
        scene: 'boss_void',
        title: '¡JEFE FINAL!',
        speaker: 'SEÑOR DEL VACÍO',
        speakerColor: '#e879f9',
        portrait: 'boss',
        text: 'El aire se desgarra entre los contenedores. Una brecha púrpura libera al ápice de la mutación: el Señor del Vacío.',
        mood: 'horror',
        weather: 'storm',
        mapId: 'puerto',
        bossType: 'void_overlord',
        flashColor: '#f0abfc',
        shake: true,
        durationSec: 5.8,
        voicePitch: 0.48,
      },
      {
        scene: 'container_standoff',
        speaker: 'SUPERVIVIENTE',
        speakerColor: '#4ade80',
        portrait: 'player',
        text: '¡No vamos a morir en este muelle! ¡Todo el escuadrón, fuego a discreción!',
        mood: 'heroic',
        weather: 'storm',
        mapId: 'puerto',
        durationSec: 4.8,
        voicePitch: 1.0,
      },
    ],
  },
  {
    id: 'ch6_outro',
    title: 'Luz sobre el muelle',
    subtitle: 'Fin del Capítulo VI',
    chapterId: 6,
    kind: 'outro',
    mapId: 'puerto',
    thumbnailScene: 'heli_approach',
    shots: [
      {
        scene: 'heli_approach',
        speaker: 'PILOTO ÁGUILA',
        speakerColor: '#fde047',
        portrait: 'pilot',
        text: '¡El muelle está despejado! ¡Los reflectores los tienen! ¡Suban a bordo ahora mismo!',
        mood: 'heroic',
        weather: 'rain',
        mapId: 'puerto',
        flashColor: '#fef08a',
        durationSec: 5.4,
        voicePitch: 0.96,
      },
      {
        scene: 'heli_escape',
        speaker: 'COM. VALENCIA',
        speakerColor: '#f59e0b',
        portrait: 'commander',
        text: '¡Lo logramos! Todo el escuadrón arriba... ¡despega Águila, sácalos de Zona Muerta!',
        mood: 'heroic',
        weather: 'embers',
        mapId: 'puerto',
        shake: true,
        durationSec: 5.6,
        voicePitch: 0.88,
      },
    ],
  },

  // ================= GRAN EPÍLOGO FINAL =================
  {
    id: 'finale',
    title: 'Gran Final: Nuevo Horizonte',
    subtitle: 'Epílogo · 06:14',
    chapterId: null,
    kind: 'finale',
    mapId: 'puerto',
    thumbnailScene: 'dawn_city',
    shots: [
      {
        scene: 'dawn_city',
        title: 'CAMPAÑA COMPLETADA',
        speaker: 'NARRADOR',
        speakerColor: '#fde047',
        portrait: 'narrator',
        text: 'El sol tiñe de oro el humo sobre la ciudad caída. El laboratorio Bio-X arde a lo lejos y las muestras del suero están a salvo.',
        mood: 'heroic',
        weather: 'embers',
        mapId: 'puerto',
        durationSec: 6.4,
        voicePitch: 0.72,
      },
      {
        scene: 'heli_escape',
        speaker: 'DRA. SERRANO',
        speakerColor: '#2dd4bf',
        portrait: 'doctor',
        text: 'Con estos datos podremos fabricar una cura real. Hoy no solo sobrevivieron... le dieron una segunda oportunidad al mundo.',
        mood: 'heroic',
        weather: 'none',
        mapId: 'puerto',
        durationSec: 6.2,
        voicePitch: 1.22,
      },
      {
        scene: 'radio_cliffhanger',
        title: '¿CONTINUARÁ...?',
        speaker: 'RADIO BIO-X',
        speakerColor: '#e879f9',
        portrait: 'radio',
        text: '...transmisión cifrada recibida desde Sector 02... "El Proyecto Bio-X nunca estuvo en una sola ciudad"...',
        mood: 'mystery',
        weather: 'spores',
        mapId: 'puerto',
        flashColor: '#c084fc',
        durationSec: 6.4,
        voicePitch: 1.28,
      },
    ],
  },
];

export const CINEMATICS_BY_ID: Record<string, CinematicDef> = Object.fromEntries(
  CAMPAIGN_CINEMATICS.map((c) => [c.id, c])
);

// ===== PERSISTENCIA LOCAL DE LA CAMPAÑA =====
const CAMPAIGN_STORAGE_KEY = 'zm_campaign_v1';

export interface CampaignProgress {
  unlockedChapter: number; // 1..6
  completedChapters: number[];
  unlockedCinematics: string[];
  chapterBestScores: Record<number, number>;
  chapterBestStars: Record<number, number>; // 1..3
  prologueSeen: boolean;
}

export function createInitialCampaignProgress(): CampaignProgress {
  return {
    unlockedChapter: 1,
    completedChapters: [],
    unlockedCinematics: ['prologue', 'ch1_intro'],
    chapterBestScores: {},
    chapterBestStars: {},
    prologueSeen: false,
  };
}

export function loadCampaignProgress(): CampaignProgress {
  try {
    const raw = localStorage.getItem(CAMPAIGN_STORAGE_KEY);
    if (!raw) return createInitialCampaignProgress();
    const parsed = JSON.parse(raw) as Partial<CampaignProgress>;
    const base = createInitialCampaignProgress();
    return {
      unlockedChapter: Math.max(1, Math.min(CAMPAIGN_CHAPTERS.length, Number(parsed.unlockedChapter) || 1)),
      completedChapters: Array.isArray(parsed.completedChapters)
        ? Array.from(new Set(parsed.completedChapters.filter((n) => typeof n === 'number')))
        : [],
      unlockedCinematics: Array.isArray(parsed.unlockedCinematics)
        ? Array.from(new Set([...base.unlockedCinematics, ...parsed.unlockedCinematics]))
        : base.unlockedCinematics,
      chapterBestScores:
        parsed.chapterBestScores && typeof parsed.chapterBestScores === 'object'
          ? parsed.chapterBestScores
          : {},
      chapterBestStars:
        parsed.chapterBestStars && typeof parsed.chapterBestStars === 'object'
          ? parsed.chapterBestStars
          : {},
      prologueSeen: Boolean(parsed.prologueSeen),
    };
  } catch {
    return createInitialCampaignProgress();
  }
}

export function saveCampaignProgress(prog: CampaignProgress): void {
  try {
    localStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(prog));
  } catch {
    // ignore quota errors
  }
}

export function unlockCinematic(prog: CampaignProgress, id: string): CampaignProgress {
  if (!CINEMATICS_BY_ID[id]) return prog;
  if (prog.unlockedCinematics.includes(id)) return prog;
  const next: CampaignProgress = {
    ...prog,
    unlockedCinematics: [...prog.unlockedCinematics, id],
  };
  saveCampaignProgress(next);
  return next;
}

export function completeCampaignChapter(
  prog: CampaignProgress,
  chapterId: number,
  score: number,
  nightmare: boolean,
  downedCount = 0
): CampaignProgress {
  const ch = CAMPAIGN_CHAPTERS_BY_ID[chapterId];
  if (!ch) return prog;
  const stars = nightmare ? 3 : downedCount === 0 ? 3 : score >= 2500 ? 2 : 1;
  const unlockedCins = new Set(prog.unlockedCinematics);
  unlockedCins.add(ch.introCinematicId);
  unlockedCins.add(ch.bossCinematicId);
  unlockedCins.add(ch.outroCinematicId);
  const nextChapterId = Math.min(CAMPAIGN_CHAPTERS.length, chapterId + 1);
  if (nextChapterId > chapterId) {
    unlockedCins.add(CAMPAIGN_CHAPTERS_BY_ID[nextChapterId].introCinematicId);
  }
  if (chapterId === CAMPAIGN_CHAPTERS.length) {
    unlockedCins.add('finale');
  }
  const next: CampaignProgress = {
    ...prog,
    unlockedChapter: Math.max(prog.unlockedChapter, nextChapterId),
    completedChapters: Array.from(new Set([...prog.completedChapters, chapterId])),
    unlockedCinematics: Array.from(unlockedCins),
    chapterBestScores: {
      ...prog.chapterBestScores,
      [chapterId]: Math.max(prog.chapterBestScores[chapterId] || 0, score),
    },
    chapterBestStars: {
      ...prog.chapterBestStars,
      [chapterId]: Math.max(prog.chapterBestStars[chapterId] || 0, stars),
    },
  };
  saveCampaignProgress(next);
  return next;
}
