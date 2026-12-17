export interface Exercise {
  id: string;
  name: string;
  primaryMuscle: string;
  secondaryMuscle: string;
  joint: string;
  category: 'Básicos' | 'Balísticos/Potencia' | 'Pliométricos' | 'Auxiliares' | 'Máquinas' | 'Deporte específico/Fútbol' | 'Readaptación';
  equipment: string;
  videoUrl: string;
  instructions: string;
}

export const EXERCISES_SEED: Exercise[] = [
  // Piernas / Tren Inferior
  {
    id: 'ex-1',
    name: 'Sentadilla con Barra (Back Squat)',
    primaryMuscle: 'Cuádriceps',
    secondaryMuscle: 'Glúteos, Core, Erector de la columna',
    joint: 'Rodilla y Cadera',
    category: 'Básicos',
    equipment: 'Barra olímpica y soportes',
    videoUrl: 'https://www.youtube.com/results?search_query=Sentadilla%20con%20Barra%20(Back%20Squat)',
    instructions: 'Coloca la barra sobre los trapecios. Pies al ancho de hombros. Desciende manteniendo el pecho arriba y las rodillas alineadas con la punta de los pies.'
  },
  {
    id: 'ex-2',
    name: 'Prensa de Piernas 45°',
    primaryMuscle: 'Cuádriceps',
    secondaryMuscle: 'Glúteos, Isquiotibiales',
    joint: 'Rodilla',
    category: 'Máquinas',
    equipment: 'Máquina de prensa inclinada',
    videoUrl: 'https://www.youtube.com/results?search_query=Prensa%20de%20Piernas%2045%C2%B0',
    instructions: 'Espalda y glúteos completamente apoyados en el respaldo. Pies separados al ancho de cadera en la plataforma. Desciende controlando la fase excéntrica sin doblar la zona lumbar.'
  },
  {
    id: 'ex-3',
    name: 'Sentadilla Goblet con Mancuerna',
    primaryMuscle: 'Cuádriceps',
    secondaryMuscle: 'Core, Glúteos',
    joint: 'Rodilla y Cadera',
    category: 'Auxiliares',
    equipment: 'Mancuerna o Kettlebell',
    videoUrl: 'https://www.youtube.com/results?search_query=Sentadilla%20Goblet%20con%20Mancuerna',
    instructions: 'Sostén la mancuerna verticalmente contra el pecho con ambas manos. Baja profundamente manteniendo los codos por dentro de las rodillas.'
  },
  {
    id: 'ex-4',
    name: 'Hip Thrust con Barra',
    primaryMuscle: 'Glúteos',
    secondaryMuscle: 'Isquiotibiales',
    joint: 'Cadera',
    category: 'Básicos',
    equipment: 'Banco, Barra y Colchoneta',
    videoUrl: 'https://www.youtube.com/results?search_query=Hip%20Thrust%20con%20Barra',
    instructions: 'Apoya la escápula en el borde del banco. Coloca la barra sobre la cadera. Empuja hacia arriba extendiendo la cadera y contrayendo los glúteos al máximo arriba durante 1-2 segundos.'
  },
  {
    id: 'ex-5',
    name: 'Peso Muerto Rumano (RDL)',
    primaryMuscle: 'Isquiotibiales',
    secondaryMuscle: 'Glúteos, Erector espinal',
    joint: 'Cadera',
    category: 'Básicos',
    equipment: 'Barra o Mancuernas',
    videoUrl: 'https://www.youtube.com/results?search_query=Peso%20Muerto%20Rumano%20(RDL)',
    instructions: 'De pie, pies al ancho de hombros. Flexiona ligeramente las rodillas y lleva la cadera hacia atrás mientras deslizas la barra pegada a los muslos hasta sentir estiramiento en los isquiotibiales.'
  },
  {
    id: 'ex-6',
    name: 'Puente de Glúteos en Suelo',
    primaryMuscle: 'Glúteos',
    secondaryMuscle: 'Core',
    joint: 'Cadera',
    category: 'Auxiliares',
    equipment: 'Esterilla opcional banda elástica',
    videoUrl: 'https://www.youtube.com/results?search_query=Puente%20de%20Gl%C3%BAteos%20en%20Suelo',
    instructions: 'Acostado boca arriba, rodillas flexionadas, pies apoyados en el suelo. Eleva la cadera contrayendo los glúteos.'
  },
  {
    id: 'ex-7',
    name: 'Sentadilla Búlgara con Mancuernas',
    primaryMuscle: 'Cuádriceps',
    secondaryMuscle: 'Glúteos, Estabilizadores de cadera',
    joint: 'Rodilla y Cadera',
    category: 'Auxiliares',
    equipment: 'Banco y Mancuernas',
    videoUrl: 'https://www.youtube.com/results?search_query=Sentadilla%20B%C3%BAlgara%20con%20Mancuernas',
    instructions: 'Pie trasero apoyado en el banco. Desciende verticalmente con el torso ligeramente inclinado hacia adelante para mayor énfasis en glúteo, o torso vertical para cuádriceps.'
  },
  {
    id: 'ex-8',
    name: 'Extensión de Cuádriceps en Máquina',
    primaryMuscle: 'Cuádriceps',
    secondaryMuscle: 'Ninguno',
    joint: 'Rodilla',
    category: 'Máquinas',
    equipment: 'Máquina de extensiones',
    videoUrl: 'https://www.youtube.com/results?search_query=Extensi%C3%B3n%20de%20Cu%C3%A1driceps%20en%20M%C3%A1quina',
    instructions: 'Ajusta el rodillo contra el empeine. Extiende las piernas por completo realizando pausa de contracción máxima arriba.'
  },
  {
    id: 'ex-9',
    name: 'Curl de Isquiotibiales Acostado',
    primaryMuscle: 'Isquiotibiales',
    secondaryMuscle: 'Gemelos',
    joint: 'Rodilla',
    category: 'Máquinas',
    equipment: 'Máquina de curl femoral',
    videoUrl: 'https://www.youtube.com/results?search_query=Curl%20de%20Isquiotibiales%20Acostado',
    instructions: 'Acostado boca abajo, rodillo apoyado en la parte baja de los gemelos. Flexiona las rodillas llevando los talones hacia los glúteos.'
  },
  {
    id: 'ex-10',
    name: 'Elevación de Talones de Pie (Gemelos)',
    primaryMuscle: 'Gemelos (Gastrocnemio)',
    secondaryMuscle: 'Sóleo',
    joint: 'Tobillo',
    category: 'Auxiliares',
    equipment: 'Bloque o máquina de elevaciones',
    videoUrl: 'https://www.youtube.com/results?search_query=Elevaci%C3%B3n%20de%20Talones%20de%20Pie%20(Gemelos)',
    instructions: 'Metatarsos apoyados en el borde del bloque. Desciende buscando máximo rango de estiramiento y eleva sobre las puntas de los pies.'
  },

  // Pecho y Empuje / Tren Superior
  {
    id: 'ex-11',
    name: 'Press de Banca Plano con Barra',
    primaryMuscle: 'Pectoral Mayor',
    secondaryMuscle: 'Tríceps, Deltoides Anterior',
    joint: 'Hombro y Codo',
    category: 'Básicos',
    equipment: 'Banco plano y barra',
    videoUrl: 'https://www.youtube.com/results?search_query=Press%20de%20Banca%20Plano%20con%20Barra',
    instructions: 'Retrae las escápulas, apoya los pies firmes en el suelo. Baja la barra de forma controlada hasta tocar ligeramente el pecho a la altura de los pezones y empuja arriba.'
  },
  {
    id: 'ex-12',
    name: 'Press Inclinado con Mancuernas',
    primaryMuscle: 'Pectoral Superior (Clavicular)',
    secondaryMuscle: 'Tríceps, Deltoides Anterior',
    joint: 'Hombro y Codo',
    category: 'Auxiliares',
    equipment: 'Banco inclinado (30°-45°) y mancuernas',
    videoUrl: 'https://www.youtube.com/results?search_query=Press%20Inclinado%20con%20Mancuernas',
    instructions: 'Banco a 30-45 grados. Empuja las mancuernas hacia arriba y ligeramente juntas arriba sin chocar.'
  },
  {
    id: 'ex-13',
    name: 'Aperturas en Polea Baja (Cables)',
    primaryMuscle: 'Pectoral Mayor',
    secondaryMuscle: 'Deltoides anterior',
    joint: 'Hombro',
    category: 'Máquinas',
    equipment: 'Poleas ajustables',
    videoUrl: 'https://www.youtube.com/results?search_query=Aperturas%20en%20Polea%20Baja%20(Cables)',
    instructions: 'Brazos ligeramente flexionados abrazando un gran barril. Junta las manos frente al pecho sintiendo la contracción pectoral.'
  },
  {
    id: 'ex-14',
    name: 'Flexiones de Pecho (Push-ups)',
    primaryMuscle: 'Pectoral Mayor',
    secondaryMuscle: 'Tríceps, Core',
    joint: 'Hombro y Codo',
    category: 'Auxiliares',
    equipment: 'Peso corporal',
    videoUrl: 'https://www.youtube.com/results?search_query=Flexiones%20de%20Pecho%20(Push-ups)',
    instructions: 'Manos al ancho de hombros. Cuerpo alineado en plancha estricta. Baja el pecho rozando el suelo.'
  },
  {
    id: 'ex-15',
    name: 'Press Militar de Pie con Barra',
    primaryMuscle: 'Deltoides (Hombros)',
    secondaryMuscle: 'Tríceps, Core',
    joint: 'Hombro y Codo',
    category: 'Básicos',
    equipment: 'Barra olímpica',
    videoUrl: 'https://www.youtube.com/results?search_query=Press%20Militar%20de%20Pie%20con%20Barra',
    instructions: 'De pie, barra apoyada en las clavículas. Contrae glúteos y abdomen. Empuja la barra verticalmente por encima de la cabeza.'
  },
  {
    id: 'ex-16',
    name: 'Elevaciones Laterales con Mancuernas',
    primaryMuscle: 'Deltoides Lateral',
    secondaryMuscle: 'Trapecio superior',
    joint: 'Hombro',
    category: 'Auxiliares',
    equipment: 'Mancuernas',
    videoUrl: 'https://www.youtube.com/results?search_query=Elevaciones%20Laterales%20con%20Mancuernas',
    instructions: 'De pie, eleva los brazos hacia los lados con una ligera flexión de codo hasta la altura de los hombros, guiando con los codos.'
  },
  {
    id: 'ex-17',
    name: 'Fondos en Paralelas (Dips)',
    primaryMuscle: 'Tríceps y Pectoral Inferior',
    secondaryMuscle: 'Deltoides anterior',
    joint: 'Hombro y Codo',
    category: 'Auxiliares',
    equipment: 'Barras paralelas',
    videoUrl: 'https://www.youtube.com/results?search_query=Fondos%20en%20Paralelas%20(Dips)',
    instructions: 'Inclinación de tronco hacia adelante para enfocar pecho, o torso vertical para tríceps. Baja hasta los 90 grados en el codo.'
  },
  {
    id: 'ex-18',
    name: 'Extensiones de Tríceps en Polea con Cuerda',
    primaryMuscle: 'Tríceps',
    secondaryMuscle: 'Ninguno',
    joint: 'Codo',
    category: 'Máquinas',
    equipment: 'Polea alta con cuerda',
    videoUrl: 'https://www.youtube.com/results?search_query=Extensiones%20de%20Tr%C3%ADceps%20en%20Polea%20con%20Cuerda',
    instructions: 'Codos fijos a los costados del torso. Extiende los brazos separando los extremos de la cuerda al final.'
  },

  // Espalda y Tracción / Tren Superior
  {
    id: 'ex-19',
    name: 'Dominadas Pronas (Pull-ups)',
    primaryMuscle: 'Dorsal Ancho',
    secondaryMuscle: 'Bíceps, Redondo mayor',
    joint: 'Hombro y Codo',
    category: 'Básicos',
    equipment: 'Barra de dominadas',
    videoUrl: 'https://www.youtube.com/results?search_query=Dominadas%20Pronas%20(Pull-ups)',
    instructions: 'Agarré pronado más ancho que los hombros. Eleva el pecho hacia la barra hasta rebasarla con la barbilla.'
  },
  {
    id: 'ex-20',
    name: 'Jalón al Pecho en Polea',
    primaryMuscle: 'Dorsal Ancho',
    secondaryMuscle: 'Bíceps, Romboides',
    joint: 'Hombro y Codo',
    category: 'Máquinas',
    equipment: 'Polea alta con barra lat',
    videoUrl: 'https://www.youtube.com/results?search_query=Jal%C3%B3n%20al%20Pecho%20en%20Polea',
    instructions: 'Sentado con los muslos asegurados. Lleva la barra hacia la parte superior del pecho arqueando ligeramente la espalda.'
  },
  {
    id: 'ex-21',
    name: 'Remo con Barra Pendlay (Barbell Row)',
    primaryMuscle: 'Espalda Media (Romboides, Dorsal, Trapecio)',
    secondaryMuscle: 'Bíceps, Erector espinal',
    joint: 'Hombro y Codo',
    category: 'Básicos',
    equipment: 'Barra y discos',
    videoUrl: 'https://www.youtube.com/results?search_query=Remo%20con%20Barra%20Pendlay%20(Barbell%20Row)',
    instructions: 'Tronco inclinado casi paralelo al suelo. Lleva la barra con fuerza explosiva hacia el abdomen bajo.'
  },
  {
    id: 'ex-22',
    name: 'Remo en Punta con Agarre Neutro',
    primaryMuscle: 'Espalda Media y Dorsales',
    secondaryMuscle: 'Bíceps',
    joint: 'Hombro y Codo',
    category: 'Auxiliares',
    equipment: 'Barra T o soporte con maneral',
    videoUrl: 'https://www.youtube.com/results?search_query=Remo%20en%20Punta%20con%20Agarre%20Neutro',
    instructions: 'Mantén la espalda neutra y firme. Tira del maneral hacia el ombligo juntando las escápulas atrás.'
  },
  {
    id: 'ex-23',
    name: 'Remo Unilateral con Mancuerna (Apoyado)',
    primaryMuscle: 'Dorsal Ancho y Romboides',
    secondaryMuscle: 'Bíceps',
    joint: 'Hombro y Codo',
    category: 'Auxiliares',
    equipment: 'Banco y Mancuerna',
    videoUrl: 'https://www.youtube.com/results?search_query=Remo%20Unilateral%20con%20Mancuerna%20(Apoyado)',
    instructions: 'Rodilla y mano opuesta apoyadas en el banco. Eleva la mancuerna llevando el codo hacia la cadera.'
  },
  {
    id: 'ex-24',
    name: 'Curl de Bíceps con Barra Z',
    primaryMuscle: 'Bíceps Braquial',
    secondaryMuscle: 'Braquiorradial',
    joint: 'Codo',
    category: 'Auxiliares',
    equipment: 'Barra Z',
    videoUrl: 'https://www.youtube.com/results?search_query=Curl%20de%20B%C3%ADceps%20con%20Barra%20Z',
    instructions: 'De pie, codos pegados al torso. Flexiona los codos elevando la barra sin balancear el cuerpo.'
  },
  {
    id: 'ex-25',
    name: 'Curl Martillo con Mancuernas',
    primaryMuscle: 'Braquial Anterior y Braquiorradial',
    secondaryMuscle: 'Bíceps',
    joint: 'Codo',
    category: 'Auxiliares',
    equipment: 'Mancuernas',
    videoUrl: 'https://www.youtube.com/results?search_query=Curl%20Martillo%20con%20Mancuernas',
    instructions: 'Agarre neutro (palmas enfrentadas). Eleva las mancuernas manteniendo las muñecas firmes.'
  },

  // Core y Abdominales
  {
    id: 'ex-26',
    name: 'Plancha Abdominal Frontal (Plank)',
    primaryMuscle: 'Transverso del Abdomen y Core',
    secondaryMuscle: 'Recto abdominal, Hombros',
    joint: 'Isométrica',
    category: 'Auxiliares',
    equipment: 'Esterilla',
    videoUrl: 'https://www.youtube.com/results?search_query=Plancha%20Abdominal%20Frontal%20(Plank)',
    instructions: 'Apoyo sobre antebrazos y puntas de pies. Cuerpo en línea recta, pelvis en retroversión (glúteos y abdomen contraídos).'
  },
  {
    id: 'ex-27',
    name: 'Elevación de Piernas colgado en Barra',
    primaryMuscle: 'Recto Abdominal (Zona Baja)',
    secondaryMuscle: 'Flexores de cadera',
    joint: 'Cadera',
    category: 'Auxiliares',
    equipment: 'Barra de dominadas',
    videoUrl: 'https://www.youtube.com/results?search_query=Elevaci%C3%B3n%20de%20Piernas%20colgado%20en%20Barra',
    instructions: 'Colgado de la barra, eleva las piernas extendidas o flexionadas (knee raises) hasta la horizontal o más arriba sin balanceo.'
  },
  {
    id: 'ex-28',
    name: 'Russian Twists con Balón Medicinal',
    primaryMuscle: 'Oblicuos',
    secondaryMuscle: 'Recto abdominal',
    joint: 'Rotación de columna',
    category: 'Auxiliares',
    equipment: 'Balón medicinal o disco',
    videoUrl: 'https://www.youtube.com/results?search_query=Russian%20Twists%20con%20Bal%C3%B3n%20Medicinal',
    instructions: 'Sentado con el tronco inclinado hacia atrás a 45 grados. Rota el torso tocando el suelo a cada lado.'
  },
  {
    id: 'ex-29',
    name: 'Ab Wheel (Rueda Abdominal)',
    primaryMuscle: 'Core Integral (Transverso y Recto)',
    secondaryMuscle: 'Dorsales, Hombros',
    joint: 'Hombro y Cadera',
    category: 'Auxiliares',
    equipment: 'Rueda abdominal',
    videoUrl: 'https://www.youtube.com/results?search_query=Ab%20Wheel%20(Rueda%20Abdominal)',
    instructions: 'Rodillas apoyadas. Rueda hacia adelante manteniendo el abdomen hiper-contraído para evitar arquear la zona lumbar.'
  },
  {
    id: 'ex-30',
    name: 'Pallof Press con Polea',
    primaryMuscle: 'Oblicuos y Antirotadores del Core',
    secondaryMuscle: 'Hombros',
    joint: 'Isométrica / Antirotación',
    category: 'Auxiliares',
    equipment: 'Polea ajustable o banda',
    videoUrl: 'https://www.youtube.com/results?search_query=Pallof%20Press%20con%20Polea',
    instructions: 'De lado a la polea. Toma el mango a la altura del pecho y extiende los brazos al frente resistiendo la rotación.'
  },

  // Balísticos, Pliométricos y Deporte Específico / Fútbol
  {
    id: 'ex-31',
    name: 'Salto al Cajón (Box Jump)',
    primaryMuscle: 'Cuádriceps y Glúteos (Potencia)',
    secondaryMuscle: 'Gemelos, Core',
    joint: 'Rodilla y Cadera',
    category: 'Pliométricos',
    equipment: 'Cajón pliométrico',
    videoUrl: 'https://www.youtube.com/results?search_query=Salto%20al%20Caj%C3%B3n%20(Box%20Jump)',
    instructions: 'Flexión previa de rodillas y salto explosivo sobre el cajón amortiguando la caída con flexión de rodillas.'
  },
  {
    id: 'ex-32',
    name: 'Sentadilla con Salto (Jump Squat)',
    primaryMuscle: 'Tren Inferior (Potencia explosiva)',
    secondaryMuscle: 'Core',
    joint: 'Rodilla y Cadera',
    category: 'Balísticos/Potencia',
    equipment: 'Peso corporal o mancuernas ligeras',
    videoUrl: 'https://www.youtube.com/results?search_query=Sentadilla%20con%20Salto%20(Jump%20Squat)',
    instructions: 'Desciende en sentadilla y salta verticalmente con máxima potencia despegando los pies del suelo.'
  },
  {
    id: 'ex-33',
    name: 'Clean and Press (Cargada y Press)',
    primaryMuscle: 'Cuerpo Completo (Potencia)',
    secondaryMuscle: 'Trapecio, Hombros, Cuádriceps',
    joint: 'Múltiples',
    category: 'Balísticos/Potencia',
    equipment: 'Barra olímpica',
    videoUrl: 'https://www.youtube.com/results?search_query=Clean%20and%20Press%20(Cargada%20y%20Press)',
    instructions: 'Movimiento explosivo desde el suelo para llevar la barra a los hombros mediante triple extensión, seguido de press militar.'
  },
  {
    id: 'ex-34',
    name: 'Desplazamientos Laterales en Escalera de Agilidad',
    primaryMuscle: 'Aductores, Abductores, Tobillos (Fútbol)',
    secondaryMuscle: 'Sistema cardiovascular',
    joint: 'Tobillo y Rodilla',
    category: 'Deporte específico/Fútbol',
    equipment: 'Escalera de agilidad',
    videoUrl: 'https://www.youtube.com/results?search_query=Desplazamientos%20Laterales%20en%20Escalera%20de%20Agilidad',
    instructions: 'Coordinación de pies rápida y ágil entrando y saliendo de los cuadros de la escalera lateralmente.'
  },
  {
    id: 'ex-35',
    name: 'Sprint Resistido con Arnés',
    primaryMuscle: 'Cuádriceps, Isquiotibiales (Aceleración)',
    secondaryMuscle: 'Core, Glúteos',
    joint: 'Cadera y Rodilla',
    category: 'Deporte específico/Fútbol',
    equipment: 'Arnés y cuerda elástica o trineo',
    videoUrl: 'https://www.youtube.com/results?search_query=Sprint%20Resistido%20con%20Arn%C3%A9s',
    instructions: 'Sprint corto de 10-20 metros venciendo la resistencia del arnés con alta inclinación frontal.'
  },
  {
    id: 'ex-36',
    name: 'Cambios de Dirección Reactivos (Drill 5-10-5)',
    primaryMuscle: 'Glúteos, Aductores, Estabilizadores (Fútbol)',
    secondaryMuscle: 'Tobillos',
    joint: 'Múltiples',
    category: 'Deporte específico/Fútbol',
    equipment: 'Conos de marcaje',
    videoUrl: 'https://www.youtube.com/results?search_query=Cambios%20de%20Direcci%C3%B3n%20Reactivos%20(Drill%205-10-5)',
    instructions: 'Sprints cortos con frenadas secas y cambios de sentido orientados a agilidad en cancha.'
  },
  {
    id: 'ex-37',
    name: 'Kettlebell Swing (Balanceo con Pesas Rusa)',
    primaryMuscle: 'Cadena Posterior (Glúteos e Isquios)',
    secondaryMuscle: 'Core, Espalda',
    joint: 'Cadera',
    category: 'Balísticos/Potencia',
    equipment: 'Kettlebell',
    videoUrl: 'https://www.youtube.com/results?search_query=Kettlebell%20Swing%20(Balanceo%20con%20Pesas%20Rusa)',
    instructions: 'Bisagra de cadera explosiva (hip hinge) para propulsar el kettlebell hacia adelante usando la potencia de glúteos.'
  },
  {
    id: 'ex-38',
    name: 'Lanzamiento de Balón Medicinal contra Pared (Wall Ball)',
    primaryMuscle: 'Cuádriceps, Hombros y Core',
    secondaryMuscle: 'Glúteos',
    joint: 'Múltiples',
    category: 'Balísticos/Potencia',
    equipment: 'Balón medicinal y pared',
    videoUrl: 'https://www.youtube.com/results?search_query=Lanzamiento%20de%20Bal%C3%B3n%20Medicinal%20contra%20Pared%20(Wall%20Ball)',
    instructions: 'Sentadilla profunda seguida de extensión explosiva para lanzar el balón a un blanco elevado en la pared.'
  },

  // Readaptación y Prevención de Lesiones
  {
    id: 'ex-39',
    name: 'Excéntrico Nórdico de Isquiotibiales (Nordic Curl)',
    primaryMuscle: 'Isquiotibiales',
    secondaryMuscle: 'Glúteos, Core',
    joint: 'Rodilla',
    category: 'Readaptación',
    equipment: 'Soporte o compañero',
    videoUrl: 'https://www.youtube.com/results?search_query=Exc%C3%A9ntrico%20N%C3%B3rdico%20de%20Isquiotibiales%20(Nordic%20Curl)',
    instructions: 'De rodillas con los pies sujetos. Desciende el torso hacia adelante lo más lento posible frenando con los isquiotibiales.'
  },
  {
    id: 'ex-40',
    name: 'Excentricidad en Polea para Rotuliano (Decline Squat)',
    primaryMuscle: 'Cuádriceps y Tendón Rotuliano',
    secondaryMuscle: 'Estabilizadores',
    joint: 'Rodilla',
    category: 'Readaptación',
    equipment: 'Cuña declinada',
    videoUrl: 'https://www.youtube.com/results?search_query=Excentricidad%20en%20Polea%20para%20Rotuliano%20(Decline%20Squat)',
    instructions: 'Sentadilla unipodal sobre plano inclinado para readaptación de tendinopatía rotuliana.'
  },
  {
    id: 'ex-41',
    name: 'Clamshell con Banda (Aductores/Glúteo Medio)',
    primaryMuscle: 'Glúteo Medio',
    secondaryMuscle: 'Rotadores externos de cadera',
    joint: 'Cadera',
    category: 'Readaptación',
    equipment: 'Banda elástica circular',
    videoUrl: 'https://www.youtube.com/results?search_query=Clamshell%20con%20Banda%20(Aductores%2FGl%C3%BAteo%20Medio)',
    instructions: 'De costado, rodillas flexionadas a 90 grados con banda en muslos. Abre la rodilla superior sin rotar la pelvis.'
  },
  {
    id: 'ex-42',
    name: 'Paseo de Granjero con Mancuernas (Farmer\'s Walk)',
    primaryMuscle: 'Agarre, Trapecio y Core',
    secondaryMuscle: 'Antebrazos, Estabilizadores',
    joint: 'Isométrica',
    category: 'Auxiliares',
    equipment: 'Mancuernas pesadas o barras',
    videoUrl: 'https://www.youtube.com/results?search_query=Paseo%20de%20Granjero%20con%20Mancuernas%20(Farmer%5C',
    instructions: 'Camina erguido con pesas pesadas en ambas manos manteniendo postura estricta y paso firme.'
  },
  {
    id: 'ex-43',
    name: 'Face Pull en Polea Alta',
    primaryMuscle: 'Deltoides Posterior y Romboides',
    secondaryMuscle: 'Manguito rotador',
    joint: 'Hombro',
    category: 'Auxiliares',
    equipment: 'Polea alta con cuerda',
    videoUrl: 'https://www.youtube.com/results?search_query=Face%20Pull%20en%20Polea%20Alta',
    instructions: 'Tira de la cuerda hacia la cara separando las manos y llevando los codos hacia atrás y arriba (rotación externa).'
  },
  {
    id: 'ex-44',
    name: 'Elevación de Cadera Unipodal (Single-leg Bridge)',
    primaryMuscle: 'Glúteos y Estabilizadores de pelvis',
    secondaryMuscle: 'Isquios',
    joint: 'Cadera',
    category: 'Readaptación',
    equipment: 'Esterilla',
    videoUrl: 'https://www.youtube.com/results?search_query=Elevaci%C3%B3n%20de%20Cadera%20Unipodal%20(Single-leg%20Bridge)',
    instructions: 'Apoyo con una sola pierna y elevación de pelvis controlando que la cadera no se decline hacia un lado.'
  },
  {
    id: 'ex-45',
    name: 'Zancadas hacia Atrás (Reverse Lunges)',
    primaryMuscle: 'Cuádriceps y Glúteos',
    secondaryMuscle: 'Core',
    joint: 'Rodilla y Cadera',
    category: 'Auxiliares',
    equipment: 'Peso corporal o mancuernas',
    videoUrl: 'https://www.youtube.com/results?search_query=Zancadas%20hacia%20Atr%C3%A1s%20(Reverse%20Lunges)',
    instructions: 'Paso largo hacia atrás bajando la rodilla trasera casi hasta tocar el suelo. Excelente protección articular.'
  },
  {
    id: 'ex-46',
    name: 'Sentadilla Sissy',
    primaryMuscle: 'Cuádriceps (Énfasis en porción distal)',
    secondaryMuscle: 'Core',
    joint: 'Rodilla',
    category: 'Auxiliares',
    equipment: 'Soporte sissy o barra de apoyo',
    videoUrl: 'https://www.youtube.com/results?search_query=Sentadilla%20Sissy',
    instructions: 'Inclinación del cuerpo hacia atrás elevando talones y adelantando rodillas para máxima tensión en cuádriceps.'
  },
  {
    id: 'ex-47',
    name: 'Curl de Bíceps en Banco Inclinado',
    primaryMuscle: 'Bíceps Braquial (Cabeza larga)',
    secondaryMuscle: 'Antebrazos',
    joint: 'Codo',
    category: 'Auxiliares',
    equipment: 'Banco inclinado y mancuernas',
    videoUrl: 'https://www.youtube.com/results?search_query=Curl%20de%20B%C3%ADceps%20en%20Banco%20Inclinado',
    instructions: 'Banco a 45-60 grados. Deja los brazos colgados hacia atrás para estirar al máximo la cabeza larga del bíceps.'
  },
  {
    id: 'ex-48',
    name: 'Extensiones de Tríceps Overhead con Mancuerna',
    primaryMuscle: 'Tríceps (Cabeza larga)',
    secondaryMuscle: 'Core',
    joint: 'Codo y Hombro',
    category: 'Auxiliares',
    equipment: 'Mancuerna',
    videoUrl: 'https://www.youtube.com/results?search_query=Extensiones%20de%20Tr%C3%ADceps%20Overhead%20con%20Mancuerna',
    instructions: 'Sostén la mancuerna por detrás de la cabeza y extiende los brazos hacia arriba.'
  },
  {
    id: 'ex-49',
    name: 'Prensa en Máquina Hack',
    primaryMuscle: 'Cuádriceps',
    secondaryMuscle: 'Glúteos',
    joint: 'Rodilla y Cadera',
    category: 'Máquinas',
    equipment: 'Máquina Hack Squat',
    videoUrl: 'https://www.youtube.com/results?search_query=Prensa%20en%20M%C3%A1quina%20Hack',
    instructions: 'Apoya la espalda en el respaldo acolchado. Pies separados al ancho de hombros. Desciende controlando.'
  },
  {
    id: 'ex-50',
    name: 'Elevación de Rodillas en Paralelas (Capitán)',
    primaryMuscle: 'Recto Abdominal',
    secondaryMuscle: 'Flexores de cadera',
    joint: 'Cadera',
    category: 'Auxiliares',
    equipment: 'Torre de dominadas/fondos',
    videoUrl: 'https://www.youtube.com/results?search_query=Elevaci%C3%B3n%20de%20Rodillas%20en%20Paralelas%20(Capit%C3%A1n)',
    instructions: 'Apoyado en antebrazos, eleva las rodillas flexionadas hacia el pecho con control.'
  },
  {
    id: 'ex-51',
    name: 'Zancadas Caminando (Walking Lunges)',
    primaryMuscle: 'Cuádriceps y Glúteos',
    secondaryMuscle: 'Estabilizadores',
    joint: 'Rodilla y Cadera',
    category: 'Auxiliares',
    equipment: 'Mancuernas',
    videoUrl: 'https://www.youtube.com/results?search_query=Zancadas%20Caminando%20(Walking%20Lunges)',
    instructions: 'Pasos dinámicos hacia adelante encadenados manteniendo el torso erguido.'
  },
  {
    id: 'ex-52',
    name: 'Pull-over con Mancuerna en Banco Plano',
    primaryMuscle: 'Pectoral Mayor y Dorsal Ancho',
    secondaryMuscle: 'Serrato anterior',
    joint: 'Hombro',
    category: 'Auxiliares',
    equipment: 'Banco y mancuerna',
    videoUrl: 'https://www.youtube.com/results?search_query=Pull-over%20con%20Mancuerna%20en%20Banco%20Plano',
    instructions: 'Acostado transversalmente o longitudinalmente en el banco, lleva la mancuerna por detrás de la cabeza estirando la caja torácica.'
  },
  {
    id: 'ex-53',
    name: 'Encogimientos de Hombros con Mancuernas (Shrugs)',
    primaryMuscle: 'Trapecio Superior',
    secondaryMuscle: 'Antebrazos',
    joint: 'Escápula',
    category: 'Auxiliares',
    equipment: 'Mancuernas pesadas',
    videoUrl: 'https://www.youtube.com/results?search_query=Encogimientos%20de%20Hombros%20con%20Mancuernas%20(Shrugs)',
    instructions: 'Eleva los hombros hacia las orejas de forma vertical haciendo pausa arriba.'
  },
  {
    id: 'ex-54',
    name: 'Aductores en Máquina Sentado',
    primaryMuscle: 'Aductores (Muslo interno)',
    secondaryMuscle: 'Core',
    joint: 'Cadera',
    category: 'Máquinas',
    equipment: 'Máquina de aductores',
    videoUrl: 'https://www.youtube.com/results?search_query=Aductores%20en%20M%C3%A1quina%20Sentado',
    instructions: 'Junta las piernas contra la resistencia de los cojines controlando el retorno.'
  },
  {
    id: 'ex-55',
    name: 'Abductores en Máquina Sentado',
    primaryMuscle: 'Glúteo Medio y Menor',
    secondaryMuscle: 'Tensor de la fascia lata',
    joint: 'Cadera',
    category: 'Máquinas',
    equipment: 'Máquina de abductores',
    videoUrl: 'https://www.youtube.com/results?search_query=Abductores%20en%20M%C3%A1quina%20Sentado',
    instructions: 'Separa las piernas hacia afuera contra la resistencia empujando con los glúteos.'
  },
  {
    id: 'ex-56',
    name: 'Remo al Mentón con Barra Z',
    primaryMuscle: 'Deltoides y Trapecio',
    secondaryMuscle: 'Bíceps',
    joint: 'Hombro y Codo',
    category: 'Auxiliares',
    equipment: 'Barra Z',
    videoUrl: 'https://www.youtube.com/results?search_query=Remo%20al%20Ment%C3%B3n%20con%20Barra%20Z',
    instructions: 'Sube la barra guiando con los codos hacia arriba y afuera, sin rebasar la altura de la barbilla.'
  },
  {
    id: 'ex-57',
    name: 'Curl Concentrado con Mancuerna',
    primaryMuscle: 'Bíceps (Pico del bíceps)',
    secondaryMuscle: 'Ninguno',
    joint: 'Codo',
    category: 'Auxiliares',
    equipment: 'Banco y mancuerna',
    videoUrl: 'https://www.youtube.com/results?search_query=Curl%20Concentrado%20con%20Mancuerna',
    instructions: 'Sentado, codo apoyado en la parte interna del muslo. Flexiona aislando totalmente el bíceps.'
  },
  {
    id: 'ex-58',
    name: 'Fondos en Máquina Asistida',
    primaryMuscle: 'Tríceps y Pectoral',
    secondaryMuscle: 'Deltoides',
    joint: 'Hombro y Codo',
    category: 'Máquinas',
    equipment: 'Máquina de fondos asistidos',
    videoUrl: 'https://www.youtube.com/results?search_query=Fondos%20en%20M%C3%A1quina%20Asistida',
    instructions: 'Rodillas o pies sobre la plataforma de asistencia. Realiza el empuje completo hacia arriba.'
  },
  {
    id: 'ex-59',
    name: 'Dominadas Asistidas con Banda o Máquina',
    primaryMuscle: 'Dorsal Ancho y Bíceps',
    secondaryMuscle: 'Romboides',
    joint: 'Hombro y Codo',
    category: 'Máquinas',
    equipment: 'Máquina o banda de asistencia',
    videoUrl: 'https://www.youtube.com/results?search_query=Dominadas%20Asistidas%20con%20Banda%20o%20M%C3%A1quina',
    instructions: 'Sube utilizando el contrapeso de la máquina para dominar la técnica de tracción.'
  },
  {
    id: 'ex-60',
    name: 'Rotación Externa de Hombro con Polea (Manguito)',
    primaryMuscle: 'Manguito Rotador (Infraespinoso y Redondo menor)',
    secondaryMuscle: 'Estabilizadores de hombro',
    joint: 'Hombro',
    category: 'Readaptación',
    equipment: 'Polea baja o banda elástica',
    videoUrl: 'https://www.youtube.com/results?search_query=Rotaci%C3%B3n%20Externa%20de%20Hombro%20con%20Polea%20(Manguito)',
    instructions: 'Codo pegado al costado del cuerpo. Rota el antebrazo hacia afuera de forma controlada.'
  }
];
