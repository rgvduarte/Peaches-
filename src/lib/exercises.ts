import type { Exercise } from './types';

// Curated library. Cues are short, concrete and written for someone training alone at home.
export const EXERCISES: Exercise[] = [
  // Aquecimento
  { id: 'marcha', name: 'Marcha no lugar', kind: 'aquecimento', areas: ['cardio'], impact: 'baixo', difficulty: 1, cues: ['Joelhos à altura da anca', 'Braços acompanham o ritmo'] },
  { id: 'circulos-anca', name: 'Círculos de anca', kind: 'aquecimento', areas: ['mobilidade'], impact: 'baixo', difficulty: 1, cues: ['Mãos na cintura', 'Muda de sentido a meio'] },
  { id: 'gato-vaca', name: 'Gato-vaca', kind: 'aquecimento', areas: ['mobilidade', 'core'], equipment: 'tapete', impact: 'baixo', difficulty: 1, cues: ['Inspira ao arquear', 'Expira ao arredondar'], avoid: ['pulsos'] },
  { id: 'agachamento-bracos', name: 'Agachamento com alcance', kind: 'aquecimento', areas: ['pernas', 'mobilidade'], impact: 'baixo', difficulty: 1, cues: ['Desce devagar', 'Estica os braços ao subir'] },
  { id: 'rotacao-toracica', name: 'Rotação torácica em pé', kind: 'aquecimento', areas: ['mobilidade', 'superior'], impact: 'baixo', difficulty: 1, cues: ['Anca fixa', 'Roda só o tronco'] },
  { id: 'jacks-sem-salto', name: 'Jacks sem salto', kind: 'aquecimento', areas: ['cardio'], impact: 'baixo', difficulty: 1, cues: ['Passo lateral alternado', 'Braços acima da cabeça'] },
  { id: 'ponte-ativa', name: 'Ponte de glúteo ativa', kind: 'aquecimento', areas: ['gluteos'], equipment: 'tapete', impact: 'baixo', difficulty: 1, cues: ['Pés à largura da anca', 'Aperta os glúteos no topo'] },
  { id: 'lunge-alcance', name: 'Afundo com rotação', kind: 'aquecimento', areas: ['pernas', 'mobilidade'], impact: 'baixo', difficulty: 1, sides: true, cues: ['Passo largo atrás', 'Roda o tronco para a perna da frente'], avoid: ['joelhos'] },

  // Glúteos
  { id: 'ponte', name: 'Ponte de glúteo', kind: 'forca', areas: ['gluteos'], equipment: 'tapete', impact: 'baixo', difficulty: 1, cues: ['Empurra pelos calcanhares', 'Costelas em baixo, sem arquear'] },
  { id: 'ponte-unilateral', name: 'Ponte a uma perna', kind: 'forca', areas: ['gluteos', 'core'], equipment: 'tapete', impact: 'baixo', difficulty: 2, sides: true, cues: ['Anca nivelada', 'Sobe em 1, desce em 3'] },
  { id: 'hip-thrust-pausa', name: 'Ponte com pausa de 3s', kind: 'forca', areas: ['gluteos'], equipment: 'tapete', impact: 'baixo', difficulty: 2, cues: ['Segura 3 segundos no topo', 'Queixo recolhido'] },
  { id: 'abducao-banda', name: 'Abertura de joelhos com banda', kind: 'forca', areas: ['gluteos'], equipment: 'banda', impact: 'baixo', difficulty: 1, cues: ['Banda acima dos joelhos', 'Abre contra a resistência'] },
  { id: 'passo-lateral-banda', name: 'Passo lateral com banda', kind: 'forca', areas: ['gluteos', 'pernas'], equipment: 'banda', impact: 'baixo', difficulty: 2, cues: ['Semi-agachada', 'Nunca juntes os pés'] },
  { id: 'kickback', name: 'Coice de glúteo em quatro apoios', kind: 'forca', areas: ['gluteos'], equipment: 'tapete', impact: 'baixo', difficulty: 1, sides: true, cues: ['Joelho a 90°', 'Calcanhar em direção ao teto'], avoid: ['pulsos'] },
  { id: 'fire-hydrant', name: 'Abdução em quatro apoios', kind: 'forca', areas: ['gluteos'], equipment: 'tapete', impact: 'baixo', difficulty: 1, sides: true, cues: ['Anca não roda', 'Movimento curto e controlado'], avoid: ['pulsos'] },
  { id: 'clamshell', name: 'Concha deitada de lado', kind: 'forca', areas: ['gluteos'], equipment: 'tapete', impact: 'baixo', difficulty: 1, sides: true, cues: ['Pés juntos', 'Abre o joelho sem rodar a anca'] },
  { id: 'kb-rdl', name: 'Peso morto romeno com kettlebell', kind: 'forca', areas: ['gluteos', 'pernas'], equipment: 'kettlebell', impact: 'baixo', difficulty: 2, cues: ['Anca para trás, joelhos suaves', 'Costas longas, kettlebell junto às pernas'] },
  { id: 'rdl-uma-perna', name: 'Peso morto a uma perna', kind: 'forca', areas: ['gluteos', 'pernas', 'core'], impact: 'baixo', difficulty: 3, sides: true, cues: ['Anca e ombros nivelados', 'Apoia a mão na parede se precisares'] },
  { id: 'good-morning', name: 'Good morning', kind: 'forca', areas: ['gluteos', 'pernas'], impact: 'baixo', difficulty: 1, cues: ['Mãos atrás da cabeça', 'Dobra pela anca, joelhos suaves'] },

  // Pernas
  { id: 'agachamento', name: 'Agachamento', kind: 'forca', areas: ['pernas', 'gluteos'], impact: 'baixo', difficulty: 1, cues: ['Peso nos calcanhares', 'Joelhos na direção dos pés'] },
  { id: 'agachamento-sumo', name: 'Agachamento sumo', kind: 'forca', areas: ['pernas', 'gluteos'], impact: 'baixo', difficulty: 1, cues: ['Pés largos, pontas para fora', 'Tronco direito'] },
  { id: 'kb-goblet', name: 'Agachamento goblet', kind: 'forca', areas: ['pernas', 'gluteos', 'core'], equipment: 'kettlebell', impact: 'baixo', difficulty: 2, cues: ['Kettlebell pelas pegas, junto ao peito', 'Cotovelos entre os joelhos'] },
  { id: 'agachamento-pausa', name: 'Agachamento com pausa', kind: 'forca', areas: ['pernas', 'gluteos'], impact: 'baixo', difficulty: 2, cues: ['Pausa 2s em baixo', 'Sobe com intenção'], avoid: ['joelhos'] },
  { id: 'afundo-reverso', name: 'Afundo atrás', kind: 'forca', areas: ['pernas', 'gluteos'], impact: 'baixo', difficulty: 2, sides: true, cues: ['Joelho de trás quase toca no chão', 'Peso na perna da frente'], avoid: ['joelhos'] },
  { id: 'afundo-lateral', name: 'Afundo lateral', kind: 'forca', areas: ['pernas', 'gluteos'], impact: 'baixo', difficulty: 2, sides: true, cues: ['Senta na anca da perna dobrada', 'Outra perna esticada'] },
  { id: 'bulgaro', name: 'Agachamento búlgaro', kind: 'forca', areas: ['pernas', 'gluteos'], impact: 'baixo', difficulty: 3, sides: true, cues: ['Pé de trás numa cadeira', 'Tronco ligeiramente inclinado'], avoid: ['joelhos'] },
  { id: 'cadeira-parede', name: 'Cadeira na parede', kind: 'forca', areas: ['pernas'], impact: 'baixo', difficulty: 2, cues: ['Coxas paralelas ao chão', 'Costas coladas à parede'], avoid: ['joelhos'] },
  { id: 'gemeos', name: 'Elevação de gémeos', kind: 'forca', areas: ['pernas'], impact: 'baixo', difficulty: 1, cues: ['Sobe alto', 'Desce devagar'] },
  { id: 'curtsy', name: 'Afundo cruzado', kind: 'forca', areas: ['pernas', 'gluteos'], impact: 'baixo', difficulty: 2, sides: true, cues: ['Cruza a perna atrás', 'Anca virada para a frente'], avoid: ['joelhos'] },

  // Core
  { id: 'dead-bug', name: 'Dead bug', kind: 'forca', areas: ['core'], equipment: 'tapete', impact: 'baixo', difficulty: 1, cues: ['Lombar colada ao chão', 'Braço e perna opostos'] },
  { id: 'prancha', name: 'Prancha de antebraços', kind: 'forca', areas: ['core', 'superior'], equipment: 'tapete', impact: 'baixo', difficulty: 2, cues: ['Corpo em linha', 'Aperta glúteos e abdómen'] },
  { id: 'prancha-lateral', name: 'Prancha lateral', kind: 'forca', areas: ['core'], equipment: 'tapete', impact: 'baixo', difficulty: 2, sides: true, cues: ['Anca alta', 'Cotovelo por baixo do ombro'] },
  { id: 'bird-dog', name: 'Bird dog', kind: 'forca', areas: ['core', 'gluteos'], equipment: 'tapete', impact: 'baixo', difficulty: 1, cues: ['Braço e perna opostos', 'Costas como uma mesa'], avoid: ['pulsos'] },
  { id: 'hollow', name: 'Hollow hold', kind: 'forca', areas: ['core'], equipment: 'tapete', impact: 'baixo', difficulty: 3, cues: ['Lombar no chão', 'Dobra os joelhos para facilitar'], avoid: ['lombar'] },
  { id: 'toque-ombros', name: 'Prancha com toque nos ombros', kind: 'forca', areas: ['core', 'superior'], equipment: 'tapete', impact: 'baixo', difficulty: 2, cues: ['Pés afastados', 'Anca sem balançar'], avoid: ['pulsos'] },
  { id: 'heel-taps', name: 'Toque nos calcanhares', kind: 'forca', areas: ['core'], equipment: 'tapete', impact: 'baixo', difficulty: 1, cues: ['Ombros ligeiramente levantados', 'Inclina de lado a lado'] },
  { id: 'russian-twist', name: 'Rotação sentada', kind: 'forca', areas: ['core'], equipment: 'tapete', impact: 'baixo', difficulty: 2, cues: ['Peito aberto', 'Roda a partir das costelas'], avoid: ['lombar'] },
  { id: 'pallof', name: 'Pallof press com banda', kind: 'forca', areas: ['core'], equipment: 'banda', impact: 'baixo', difficulty: 2, sides: true, cues: ['Banda presa ao lado', 'Empurra em frente sem rodar'] },
  { id: 'reverse-crunch', name: 'Abdominal invertido', kind: 'forca', areas: ['core'], equipment: 'tapete', impact: 'baixo', difficulty: 2, cues: ['Joelhos ao peito', 'Enrola a bacia, sem embalo'] },

  // Superior
  { id: 'flexao-inclinada', name: 'Flexão inclinada', kind: 'forca', areas: ['superior', 'core'], impact: 'baixo', difficulty: 1, cues: ['Mãos numa bancada ou sofá', 'Cotovelos a 45°'], avoid: ['pulsos'] },
  { id: 'flexao-joelhos', name: 'Flexão de joelhos', kind: 'forca', areas: ['superior', 'core'], equipment: 'tapete', impact: 'baixo', difficulty: 2, cues: ['Linha de joelhos à cabeça', 'Peito perto do chão'], avoid: ['pulsos'] },
  { id: 'kb-row', name: 'Remada unilateral com kettlebell', kind: 'forca', areas: ['superior', 'core'], equipment: 'kettlebell', impact: 'baixo', difficulty: 2, sides: true, cues: ['Mão livre numa cadeira, costas direitas', 'Cotovelo para trás, junto ao corpo'] },
  { id: 'remada-banda', name: 'Remada com banda', kind: 'forca', areas: ['superior'], equipment: 'banda', impact: 'baixo', difficulty: 1, cues: ['Ombros para baixo', 'Junta as omoplatas'] },
  { id: 'press-banda', name: 'Press de ombros com elástico', kind: 'forca', areas: ['superior'], equipment: 'banda', impact: 'baixo', difficulty: 1, cues: ['Pisa o elástico, mãos à altura dos ombros', 'Sobe na vertical, costelas em baixo'] },
  { id: 'biceps-banda', name: 'Curl de bíceps com elástico', kind: 'forca', areas: ['superior'], equipment: 'banda', impact: 'baixo', difficulty: 1, cues: ['Pisa o elástico, cotovelos fixos', 'Desce em 3 segundos'] },
  { id: 'triceps-banda', name: 'Extensão de tríceps com elástico', kind: 'forca', areas: ['superior'], equipment: 'banda', impact: 'baixo', difficulty: 1, cues: ['Mãos atrás da cabeça, cotovelos ao teto', 'Estica os braços sem mexer os cotovelos'] },
  { id: 'kb-floor-press', name: 'Press de peito no chão com kettlebell', kind: 'forca', areas: ['superior'], equipment: 'kettlebell', impact: 'baixo', difficulty: 2, sides: true, cues: ['Deitada, joelhos dobrados', 'Pulso direito, empurra para o teto'] },
  { id: 'triceps-cadeira', name: 'Dips na cadeira', kind: 'forca', areas: ['superior'], impact: 'baixo', difficulty: 2, cues: ['Cotovelos para trás', 'Ombros longe das orelhas'], avoid: ['pulsos'] },
  { id: 'y-raise', name: 'Elevação em Y deitada', kind: 'forca', areas: ['superior'], equipment: 'tapete', impact: 'baixo', difficulty: 1, cues: ['Barriga para baixo', 'Polegares para cima'] },
  { id: 'pull-apart', name: 'Abertura de banda', kind: 'forca', areas: ['superior'], equipment: 'banda', impact: 'baixo', difficulty: 1, cues: ['Braços esticados à frente', 'Abre até ao peito'] },
  { id: 'anjos-parede', name: 'Anjos na parede', kind: 'mobilidade', areas: ['superior', 'mobilidade'], impact: 'baixo', difficulty: 1, cues: ['Costas e braços na parede', 'Desliza devagar'] },

  // Cardio
  { id: 'jumping-jacks', name: 'Jumping jacks', kind: 'cardio', areas: ['cardio'], impact: 'alto', difficulty: 1, cues: ['Aterra suave', 'Ritmo constante'], avoid: ['joelhos', 'sem_saltos'] },
  { id: 'skaters', name: 'Patinadores', kind: 'cardio', areas: ['cardio', 'gluteos'], impact: 'alto', difficulty: 2, cues: ['Salto lateral', 'Equilibra na perna de apoio'], avoid: ['joelhos', 'sem_saltos'] },
  { id: 'skaters-baixo', name: 'Patinadores sem salto', kind: 'cardio', areas: ['cardio', 'gluteos'], impact: 'baixo', difficulty: 1, cues: ['Passo largo atrás em diagonal', 'Toca no chão se conseguires'] },
  { id: 'mountain-climbers', name: 'Escaladores', kind: 'cardio', areas: ['cardio', 'core'], equipment: 'tapete', impact: 'baixo', difficulty: 2, cues: ['Ombros por cima das mãos', 'Joelhos ao peito alternados'], avoid: ['pulsos'] },
  { id: 'agachamento-salto', name: 'Agachamento com salto', kind: 'cardio', areas: ['cardio', 'pernas'], impact: 'alto', difficulty: 3, cues: ['Aterra macio', 'Volta logo ao agachamento'], avoid: ['joelhos', 'sem_saltos'] },
  { id: 'joelhos-altos', name: 'Joelhos altos', kind: 'cardio', areas: ['cardio'], impact: 'alto', difficulty: 2, cues: ['Braços ativos', 'Pés rápidos'], avoid: ['joelhos', 'sem_saltos'] },
  { id: 'boxe', name: 'Socos rápidos', kind: 'cardio', areas: ['cardio', 'superior', 'core'], impact: 'baixo', difficulty: 1, cues: ['Pés afastados, joelhos suaves', 'Roda o tronco em cada soco'] },
  { id: 'step-joelho', name: 'Passo atrás com joelho', kind: 'cardio', areas: ['cardio', 'pernas'], impact: 'baixo', difficulty: 1, sides: true, cues: ['Recua e traz o joelho à frente', 'Ritmo rápido'] },
  { id: 'burpee-baixo', name: 'Burpee sem salto', kind: 'cardio', areas: ['cardio', 'superior', 'pernas'], impact: 'baixo', difficulty: 2, cues: ['Recua um pé de cada vez', 'Volta de pé com controlo'], avoid: ['pulsos'] },

  // Mobilidade e alongamento
  { id: 'world-greatest', name: 'Afundo com alcance ao teto', kind: 'mobilidade', areas: ['mobilidade', 'pernas'], equipment: 'tapete', impact: 'baixo', difficulty: 1, sides: true, cues: ['Mão no chão por dentro do pé', 'Abre o outro braço ao teto'] },
  { id: '90-90', name: 'Transição 90-90', kind: 'mobilidade', areas: ['mobilidade', 'gluteos'], equipment: 'tapete', impact: 'baixo', difficulty: 1, cues: ['Sentada, joelhos a 90°', 'Roda os joelhos de lado a lado'] },
  { id: 'cao-baixo', name: 'Cão a olhar para baixo', kind: 'mobilidade', areas: ['mobilidade', 'superior'], equipment: 'tapete', impact: 'baixo', difficulty: 1, cues: ['Anca para cima e para trás', 'Pedala os calcanhares'], avoid: ['pulsos'] },
  { id: 'crianca', name: 'Postura da criança', kind: 'alongamento', areas: ['mobilidade'], equipment: 'tapete', impact: 'baixo', difficulty: 1, cues: ['Joelhos afastados', 'Respira para as costas'] },
  { id: 'pombo', name: 'Alongamento de glúteo (pombo)', kind: 'alongamento', areas: ['mobilidade', 'gluteos'], equipment: 'tapete', impact: 'baixo', difficulty: 1, sides: true, cues: ['Anca quadrada', 'Usa uma almofada se precisares'], avoid: ['joelhos'] },
  { id: 'figura-4', name: 'Figura 4 deitada', kind: 'alongamento', areas: ['mobilidade', 'gluteos'], equipment: 'tapete', impact: 'baixo', difficulty: 1, sides: true, cues: ['Tornozelo sobre o joelho', 'Puxa a coxa ao peito'] },
  { id: 'isquios', name: 'Alongamento de posteriores', kind: 'alongamento', areas: ['mobilidade', 'pernas'], equipment: 'tapete', impact: 'baixo', difficulty: 1, sides: true, cues: ['Perna esticada ao teto', 'Joelho suave'] },
  { id: 'flexor-anca', name: 'Alongamento do flexor da anca', kind: 'alongamento', areas: ['mobilidade', 'pernas'], equipment: 'tapete', impact: 'baixo', difficulty: 1, sides: true, cues: ['Joelho de trás no chão', 'Encaixa a bacia e avança'] },
  { id: 'torcao', name: 'Torção deitada', kind: 'alongamento', areas: ['mobilidade', 'core'], equipment: 'tapete', impact: 'baixo', difficulty: 1, sides: true, cues: ['Joelhos para um lado', 'Ombros no chão'] },
  { id: 'peito-porta', name: 'Alongamento de peito', kind: 'alongamento', areas: ['mobilidade', 'superior'], impact: 'baixo', difficulty: 1, sides: true, cues: ['Antebraço na ombreira', 'Roda o peito para fora'] },
  { id: 'cobra', name: 'Cobra suave', kind: 'alongamento', areas: ['mobilidade', 'core'], equipment: 'tapete', impact: 'baixo', difficulty: 1, cues: ['Antebraços no chão', 'Ombros longe das orelhas'], avoid: ['lombar'] },
  { id: 'respiracao', name: 'Respiração 4-6', kind: 'alongamento', areas: ['mobilidade'], impact: 'baixo', difficulty: 1, cues: ['Inspira 4 segundos', 'Expira 6 segundos'] },
  // Kettlebell 16 kg
  { id: 'kb-deadlift', name: 'Peso morto com kettlebell', kind: 'forca', areas: ['gluteos', 'pernas'], equipment: 'kettlebell', impact: 'baixo', difficulty: 1, cues: ['Kettlebell entre os pés', 'Empurra o chão, costas longas'] },
  { id: 'kb-sumo', name: 'Peso morto sumo com kettlebell', kind: 'forca', areas: ['gluteos', 'pernas'], equipment: 'kettlebell', impact: 'baixo', difficulty: 1, cues: ['Pés largos, pontas para fora', 'Peito aberto ao subir'] },
  { id: 'kb-swing', name: 'Swing com kettlebell', kind: 'forca', areas: ['gluteos', 'pernas', 'cardio'], equipment: 'kettlebell', impact: 'baixo', difficulty: 2, cues: ['Dobra pela anca, não agaches', 'São os glúteos que levam o kettlebell ao peito'], avoid: ['lombar'] },
  { id: 'kb-bridge', name: 'Ponte com kettlebell na anca', kind: 'forca', areas: ['gluteos'], equipment: 'kettlebell', impact: 'baixo', difficulty: 2, cues: ['Kettlebell apoiado na anca, seguro com as mãos', 'Pausa de 1s no topo'] },
  { id: 'kb-lunge', name: 'Afundo atrás com kettlebell ao peito', kind: 'forca', areas: ['pernas', 'gluteos', 'core'], equipment: 'kettlebell', impact: 'baixo', difficulty: 3, sides: true, cues: ['Kettlebell junto ao peito', 'Joelho de trás quase toca no chão'], avoid: ['joelhos'] },
  { id: 'kb-march', name: 'Marcha com kettlebell de um lado', kind: 'forca', areas: ['core'], equipment: 'kettlebell', impact: 'baixo', difficulty: 1, sides: true, cues: ['Kettlebell numa mão, braço esticado', 'Tronco direito, não inclines'] },

  // Elásticos
  { id: 'agachamento-banda', name: 'Agachamento com elástico nos joelhos', kind: 'forca', areas: ['gluteos', 'pernas'], equipment: 'banda', impact: 'baixo', difficulty: 1, cues: ['Elástico acima dos joelhos', 'Empurra os joelhos para fora'] },
  { id: 'ponte-banda', name: 'Ponte com elástico', kind: 'forca', areas: ['gluteos'], equipment: 'banda', impact: 'baixo', difficulty: 1, cues: ['Elástico acima dos joelhos', 'Abre os joelhos no topo'] },
  { id: 'coice-banda', name: 'Coice em pé com elástico', kind: 'forca', areas: ['gluteos'], equipment: 'banda', impact: 'baixo', difficulty: 1, sides: true, cues: ['Elástico nos tornozelos, mão na parede', 'Perna para trás sem arquear'] },

  // Passadeira (usada em blocos próprios, não no circuito)
  { id: 'tm-aquecer', name: 'Caminhada na passadeira', kind: 'passadeira', areas: ['cardio'], equipment: 'passadeira', impact: 'baixo', difficulty: 1, cues: ['Prende a mola de segurança', '4,5 a 5 km/h, inclinação 1%'] },
  { id: 'tm-recuperar', name: 'Caminhada de recuperação', kind: 'passadeira', areas: ['cardio'], equipment: 'passadeira', impact: 'baixo', difficulty: 1, cues: ['5 km/h, inclinação 0 a 2%', 'Recupera o fôlego'] },
  { id: 'tm-inclinada', name: 'Caminhada inclinada', kind: 'passadeira', areas: ['cardio', 'gluteos'], equipment: 'passadeira', impact: 'baixo', difficulty: 1, cues: ['5,5 a 6 km/h, inclinação 8 a 12%', 'Não te agarres às barras'] },
  { id: 'tm-trote', name: 'Corrida leve', kind: 'passadeira', areas: ['cardio'], equipment: 'passadeira', impact: 'alto', difficulty: 2, cues: ['7,5 a 8,5 km/h', 'Ritmo em que ainda consegues falar'], avoid: ['joelhos'] },
  { id: 'tm-corrida', name: 'Corrida forte', kind: 'passadeira', areas: ['cardio'], equipment: 'passadeira', impact: 'alto', difficulty: 3, cues: ['9 a 11 km/h', 'Forte mas controlado, braços ativos'], avoid: ['joelhos'] },
];

export const AREA_LABEL: Record<string, string> = {
  gluteos: 'Glúteos',
  pernas: 'Pernas',
  core: 'Core',
  superior: 'Braços e costas',
  cardio: 'Cardio',
  mobilidade: 'Mobilidade',
};

export const AREA_HINT: Record<string, string> = {
  gluteos: 'Forma, força e postura da anca',
  pernas: 'Coxas, gémeos e estabilidade',
  core: 'Abdómen, lombar e equilíbrio',
  superior: 'Ombros, braços e postura',
  cardio: 'Coração a trabalhar, sem equipamento',
  mobilidade: 'Soltar a anca, as costas e respirar',
};
