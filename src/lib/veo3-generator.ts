import { allSteps, GeneratorState, StepOption } from './generator-data';

/**
 * Generates a professional VEO-3 XML prompt based on user selections
 * Following the exact structure from the provided example
 */
export function generateVEO3Prompt(selections: GeneratorState['selections']): string {
  // Helper to get option data
  const getOptionData = (stepKey: string, optionId?: string): StepOption | null => {
    if (!optionId) return null;
    const step = allSteps.find((s) => s.key === stepKey);
    if (!step) return null;
    return step.options.find((o) => o.id === optionId) || null;
  };

  // Extract all selections
  const genero = getOptionData('genero', selections.genero);
  const idade = getOptionData('faixaEtaria', selections.faixaEtaria);
  const profissao = getOptionData('profissao', selections.profissao);
  const visual = getOptionData('visual', selections.visual);
  const ambiente = getOptionData('ambiente', selections.ambiente);
  const postura = getOptionData('postura', selections.postura);
  const humor = getOptionData('humor', selections.humor);
  const enquadramento = getOptionData('enquadramento', selections.enquadramento);
  const movimento = getOptionData('movimento', selections.movimento);
  const angulo = getOptionData('angulo', selections.angulo);
  const iluminacao = getOptionData('iluminacao', selections.iluminacao);
  const qualidade = getOptionData('qualidade', selections.qualidade);
  const estiloVisual = getOptionData('estiloVisual', selections.estiloVisual);
  const roteiro = selections.roteiro || '';

  // Build descriptive strings in English (VEO-3 format)
  const genderText = genero?.id === 'masculino' ? 'man' : 'woman';
  const brazilianGender = genero?.id === 'masculino' ? 'Brazilian man' : 'Brazilian woman';

  // Age mapping
  const ageMap: Record<string, string> = {
    'jovem': 'early 20s to late 20s, youthful professional appearance',
    'adulto': 'early 30s to late 30s, established professional',
    'maduro': 'early 40s to late 40s, experienced authority',
    'senior': 'early 50s to late 50s, seasoned professional',
    'experiente': 'early 60s to late 60s, highly experienced',
    'veterano': '70+, veteran professional with wisdom',
  };
  const ageText = idade ? ageMap[idade.id] || 'professional age' : 'professional age';

  // Profession description
  const professionText = profissao?.label.toLowerCase() || 'professional';

  // Clothing/Visual
  const clothingText = visual?.label || '';

  // Environment
  const locationText = ambiente?.label.toLowerCase() || 'professional environment';

  // Posture
  const postureMap: Record<string, string> = {
    'sentado-negociacao': 'sitting in negotiation',
    'em-pe-atendimento': 'standing while attending',
    'apresentando': 'presenting',
    'demonstrando': 'demonstrating product',
    'apontando-grafico': 'pointing at graphics',
    'bracos-cruzados': 'arms crossed confident',
    'maos-bolsos': 'hands in pockets relaxed',
    'gestos-explicativos': 'explanatory gestures',
    'andando': 'walking dynamic',
    'apoiado-mesa': 'leaning on desk',
    'segurando-tablet': 'holding tablet',
    'interagindo': 'interacting',
  };
  const postureText = postura ? postureMap[postura.id] || 'neutral posture' : 'neutral posture';

  // Expression/Mood
  const expressionMap: Record<string, string> = {
    'amigavel': 'friendly welcoming expression, warm approachable face',
    'confiante': 'confident assured expression, self-assured face',
    'entusiasmado': 'enthusiastic excited expression, energetic face',
    'profissional': 'professional composed expression, formal face',
    'pensativo': 'thoughtful reflective expression, contemplative face',
    'sorridente': 'smiling genuine expression, happy face',
    'serio': 'serious focused expression, stern face',
    'relaxado': 'relaxed casual expression, easygoing face',
    'focado': 'focused concentrated expression, determined face',
    'motivado': 'motivated driven expression, inspired face',
    'acolhedor': 'welcoming receptive expression, hospitable face',
    'determinado': 'determined resolute expression, strong-willed face',
  };
  const expressionText = humor ? expressionMap[humor.id] || 'professional expression' : 'professional expression';

  // Framing
  const framingMap: Record<string, string> = {
    'super-close': 'extreme close up, intimate detail shot',
    'close': 'close up, face focused framing',
    'medio-fechado': 'medium close up, head and shoulders',
    'medio': 'medium shot, waist up framing',
    'medio-aberto': 'medium wide shot, knees up',
    'corpo-inteiro': 'full body shot, complete person',
    'plano-aberto': 'wide shot, person and environment',
    'plano-geral': 'establishing shot, broad view',
    'dois-planos': 'two shot, framing two people',
    'sobre-ombro': 'over the shoulder, dialogue perspective',
    'ponto-vista': 'point of view, subjective camera',
    'detalhe': 'detail shot, specific object focus',
  };
  const framingText = enquadramento ? framingMap[enquadramento.id] || 'medium shot' : 'medium shot';

  // Camera Movement
  const movementMap: Record<string, string> = {
    'estatico': 'static camera, locked off shot',
    'zoom-in': 'zoom in, gradual approach',
    'zoom-out': 'zoom out, gradual reveal',
    'pan-direita': 'pan right, horizontal camera movement',
    'pan-esquerda': 'pan left, horizontal camera movement',
    'tilt-cima': 'tilt up, vertical camera movement',
    'tilt-baixo': 'tilt down, vertical camera movement',
    'dolly-in': 'dolly in, camera physically moving closer',
    'dolly-out': 'dolly out, camera physically moving back',
    'tracking-lateral': 'tracking shot, lateral camera movement',
    'handheld': 'handheld, organic camera movement',
    'steadicam': 'steadicam, smooth fluid movement',
  };
  const movementText = movimento ? movementMap[movimento.id] || 'static camera' : 'static camera';

  // Camera Angle
  const angleMap: Record<string, string> = {
    'frontal': 'straight on angle, eye level',
    'tres-quartos-direita': 'three quarter right angle',
    'tres-quartos-esquerda': 'three quarter left angle',
    'perfil-direito': 'right profile angle',
    'perfil-esquerdo': 'left profile angle',
    'plonge': 'high angle, looking down',
    'contra-plonge': 'low angle, looking up',
    'zenital': 'overhead angle, birds eye view',
    'nadir': 'ground level angle, looking up',
    'olho-peixe': 'dutch angle, tilted perspective',
    'subjetiva': 'subjective angle, POV shot',
    'objetiva': 'objective angle, neutral perspective',
  };
  const angleText = angulo ? angleMap[angulo.id] || 'straight on angle' : 'straight on angle';

  // Lighting
  const lightingMap: Record<string, string> = {
    'natural-janela': 'natural window light, soft diffused illumination',
    'golden-hour': 'golden hour light, warm sunset glow',
    'luz-dura': 'hard light, dramatic shadows and contrast',
    'luz-suave': 'soft light, gentle even illumination',
    'tres-pontos': 'three point lighting, professional studio setup',
    'rembrandt': 'Rembrandt lighting, classic portrait style',
    'butterfly': 'butterfly lighting, glamour portrait style',
    'lateral': 'side lighting, dramatic dimensional light',
    'contraluz': 'backlight, rim light separation',
    'luz-alta': 'high key lighting, bright minimal shadows',
    'luz-baixa': 'low key lighting, dramatic moody shadows',
    'neon-colorido': 'neon colored light, vibrant atmospheric glow',
  };
  const lightingText = iluminacao ? lightingMap[iluminacao.id] || 'natural light' : 'natural light';

  // Voice tone based on humor
  const voiceToneMap: Record<string, string> = {
    'amigavel': 'friendly conversational voice, warm welcoming tone',
    'confiante': 'confident authoritative voice, assured tone',
    'entusiasmado': 'enthusiastic energetic voice, excited tone',
    'profissional': 'professional composed voice, formal tone',
    'pensativo': 'thoughtful measured voice, reflective tone',
    'sorridente': 'cheerful upbeat voice, happy tone',
    'serio': 'serious focused voice, stern tone',
    'relaxado': 'relaxed casual voice, easygoing tone',
    'focado': 'focused determined voice, concentrated tone',
    'motivado': 'motivational inspiring voice, driven tone',
    'acolhedor': 'welcoming receptive voice, hospitable tone',
    'determinado': 'determined resolute voice, strong tone',
  };
  const voiceTone = humor ? voiceToneMap[humor.id] || 'professional voice' : 'professional voice';

  // Generate XML
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<veo3_prompt>
  <meta>
    <aspect_ratio>9:16</aspect_ratio>
    <resolution>1080p</resolution>
    <duration>8s</duration>
    <style>Photorealistic Brazilian influencer UGC vlog</style>
  </meta>
  
  <subject>
    <person>${brazilianGender} young ${brazilianGender}, ${ageText}</person>
    <profession>young Brazilian ${genderText === 'man' ? 'male' : 'female'} ${professionText}, grooming professional, trendy style</profession>
    <clothing>${clothingText}</clothing>
    <posture>${postureText}, dynamic creative movement</posture>
    <expression>${expressionText}</expression>
    <holding>Small wireless microphone near chest content creator style always visible</holding>
    <eye_contact>Direct camera connection intimate engaging never breaking contact</eye_contact>
  </subject>
  
  <environment>
    <location>${locationText}, urban skyline</location>
  </environment>
  
  <cinematography>
    <framing>${framingText}</framing>
    <camera_movement>${movementText}</camera_movement>
    <angle>${angleText}</angle>
    <focus>Sharp on face soft blurred background separation</focus>
  </cinematography>
  
  <lighting>
    <type>${lightingText}</type>
    <quality>Flattering even illumination on face catchlights in eyes</quality>
  </lighting>
  
  <audio>
    <priority>Voice is the primary audio element crystal clear perfectly captured studio quality no distortion no clipping</priority>
    <voice_tone>${voiceTone}, community delivery</voice_tone>
    <voice_quality>Clear Brazilian Portuguese perfect diction warm resonant authentic natural speaking rhythm</voice_quality>
    <delivery>Genuine heartfelt connection speaking directly to viewer like trusted friend or mentor</delivery>
    <environment>Outdoor environment wind protection no traffic no crowds no nature sounds overwhelming voice</environment>
    <recording>Field recording quality windscreen protected lavalier voice isolated from environment</recording>
    <technical>Voice prominently forward any ambient sound barely perceptible -40dB below voice</technical>
    <lip_sync>Perfect synchronization between lip movements and audio natural mouth shapes for Portuguese phonemes</lip_sync>
    <breathing>Natural breathing patterns subtle not distracting human realistic pacing</breathing>
    <music>Absolutely none no background music no soundtrack pure voice only</music>
  </audio>
  
  <dialogue>
    <language>Brazilian Portuguese (pt-BR)</language>
    <text>${roteiro || 'Você sabia que isso pode fazer toda a diferença? Vamos descobrir juntos como funciona!'}</text>
    <accent>Natural authentic Brazilian accent regional neutral clear articulation</accent>
    <emotion>Matching facial expression genuine feeling behind words believable performance</emotion>
    <pacing>Natural conversational rhythm appropriate pauses for emphasis and breath</pacing>
  </dialogue>
  
  <technical>
    <subtitles>None</subtitles>
    <watermarks>None</watermarks>
    <artifacts>No audio artifacts no digital glitches no unnatural sounds</artifacts>
  </technical>
</veo3_prompt>`;

  return xml;
}

/**
 * Format selections as a human-readable summary
 */
export function generateSummary(selections: GeneratorState['selections']): string {
  const getLabel = (stepKey: string, optionId?: string): string => {
    if (!optionId) return 'Não selecionado';
    const step = allSteps.find((s) => s.key === stepKey);
    if (!step) return 'Não selecionado';
    const option = step.options.find((o) => o.id === optionId);
    return option?.label || 'Não selecionado';
  };

  return `
RESUMO DO PERSONAGEM VEO-3

IDENTIDADE:
• Gênero: ${getLabel('genero', selections.genero)}
• Faixa Etária: ${getLabel('faixaEtaria', selections.faixaEtaria)}
• Profissão: ${getLabel('profissao', selections.profissao)}

APARÊNCIA:
• Visual: ${getLabel('visual', selections.visual)}
• Ambiente: ${getLabel('ambiente', selections.ambiente)}

PERFORMANCE:
• Postura: ${getLabel('postura', selections.postura)}
• Humor: ${getLabel('humor', selections.humor)}

CINEMATOGRAFIA:
• Enquadramento: ${getLabel('enquadramento', selections.enquadramento)}
• Movimento: ${getLabel('movimento', selections.movimento)}
• Ângulo: ${getLabel('angulo', selections.angulo)}

TÉCNICO:
• Iluminação: ${getLabel('iluminacao', selections.iluminacao)}
• Qualidade: ${getLabel('qualidade', selections.qualidade)}
• Estilo Visual: ${getLabel('estiloVisual', selections.estiloVisual)}

ROTEIRO (${selections.roteiro ? selections.roteiro.split(/\s+/).length : 0} palavras):
${selections.roteiro || 'Não definido'}
`;
}
