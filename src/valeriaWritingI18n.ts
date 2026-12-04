// ============================================================================
// Valeria+ · Traducción de consignas y títulos de Pizarra Mágica (es/gl/en/ca)
// Vive aparte de valeriaWritingBank.ts para no alterar geometría ni hash de voz.
// ============================================================================
import type { UiLang } from './valeriaUiLang';
import type { WritingItem } from './valeriaWritingBank';

export interface WritingCopy {
  title: string;
  prompt: string;
}

const COPY: Record<UiLang, Record<string, WritingCopy>> = {
  es: {
    'crit-b': { title: 'Letra b (de barco)', prompt: 'El palo baja primero, y luego la barriga a la derecha.' },
    'crit-d': { title: 'Letra d (de dado)', prompt: 'La barriga redonda va primero, y el palo alto a la derecha.' },
    'crit-p': { title: 'Letra p (de pelota)', prompt: 'El palo baja largo hacia abajo, y la cabeza redonda arriba.' },
    'crit-q': { title: 'Letra q (de queso)', prompt: 'Primero la barriga a la izquierda, y luego el palo largo baja por la derecha.' },
    'crit-m': { title: 'Letra m (de moto)', prompt: 'Un palito y dos montañitas seguidas.' },
    'crit-n': { title: 'Letra n (de nube)', prompt: 'Un palito y UNA sola montañita. La m tiene dos; la n, una.' },
    'crit-u': { title: 'Letra u (de uva)', prompt: 'La u es un vaso: se abre arriba. La n es un puente: se abre abajo.' },
    'crit-a': { title: 'Letra a (de agua)', prompt: 'Empieza arriba a la derecha, da la vuelta entera y baja el palito.' },
    'crit-e': { title: 'Letra e (de estrella)', prompt: 'Primero la rayita del medio, y después das la vuelta hacia arriba.' },
    'crit-s': { title: 'Letra s (de sol)', prompt: 'Sale hacia la izquierda por arriba y vuelve hacia la izquierda por abajo, como una serpiente.' },
    'crit-z': { title: 'Letra z (de zapato)', prompt: 'Una raya arriba, bajas en diagonal y otra raya abajo. Tres esquinas y ya está.' },
    'crit-g': { title: 'Letra g (de gato)', prompt: 'La barriga como la de la a, y abajo un rabito que se curva hacia la izquierda.' },
    'warm-waves': { title: 'Olas del mar', prompt: 'Sube y baja suave como las olas del mar.' },
    'warm-loops': { title: 'Bucles de Lúa', prompt: 'Haz giros hacia arriba sin levantar el lápiz.' },
    'warm-zigzag': { title: 'Montañas puntiagudas', prompt: 'Sube y baja haciendo picos. Para en seco en cada punta.' },
    'warm-bridges': { title: 'Los puentes de Lúa', prompt: 'Arcos redondos que tocan el suelo y vuelven a subir. Uno detrás de otro.' },
    'warm-spiral': { title: 'El caracol de Lúa', prompt: 'Da vueltas hacia dentro sin levantar el lápiz, cada vez más pequeñas.' },
    'warm-eight': { title: 'El ocho tumbado', prompt: 'Desde el centro, una vuelta grande a un lado y otra al otro, sin parar.' },
  },
  gl: {
    'crit-b': { title: 'Letra b (de barco)', prompt: 'O pau baixa primeiro, e despois a barriga cara á dereita.' },
    'crit-d': { title: 'Letra d (de dado)', prompt: 'A barriga redonda vai primeiro, e o pau alto á dereita.' },
    'crit-p': { title: 'Letra p (de pelota)', prompt: 'O pau baixa longo cara abaixo, e a cabeza redonda arriba.' },
    'crit-q': { title: 'Letra q (de queixo)', prompt: 'Primeiro a barriga á esquerda, e despois o pau longo baixa pola dereita.' },
    'crit-m': { title: 'Letra m (de moto)', prompt: 'Un pauciño e dúas montañiñas seguidas.' },
    'crit-n': { title: 'Letra n (de nube)', prompt: 'Un pauciño e UNHA soa montañiña. A m ten dúas; a n, unha.' },
    'crit-u': { title: 'Letra u (de uva)', prompt: 'A u é un vaso: ábrese arriba. A n é unha ponte: ábrese abaixo.' },
    'crit-a': { title: 'Letra a (de auga)', prompt: 'Comeza arriba á dereita, dá a volta enteira e baixa o pauciño.' },
    'crit-e': { title: 'Letra e (de estrela)', prompt: 'Primeiro a raiña do medio, e despois dás a volta cara arriba.' },
    'crit-s': { title: 'Letra s (de sol)', prompt: 'Sae cara á esquerda por arriba e volve cara á esquerda por abaixo, coma unha serpe.' },
    'crit-z': { title: 'Letra z (de zapato)', prompt: 'Unha raia arriba, baixas en diagonal e outra raia abaixo.' },
    'crit-g': { title: 'Letra g (de gato)', prompt: 'A barriga coma a da a, e abaixo un rabiño que se curva cara á esquerda.' },
    'warm-waves': { title: 'Ondas do mar', prompt: 'Sobe e baixa suave coma as ondas do mar.' },
    'warm-loops': { title: 'Bucles de Lúa', prompt: 'Fai xiros cara arriba sen levantar o lapis.' },
    'warm-zigzag': { title: 'Montañas afiadas', prompt: 'Sobe e baixa facendo picos. Para en seco en cada punta.' },
    'warm-bridges': { title: 'As pontes de Lúa', prompt: 'Arcos redondos que tocan o chan e volven subir. Un detrás doutro.' },
    'warm-spiral': { title: 'O caracol de Lúa', prompt: 'Dá voltas cara dentro sen levantar o lapis, cada vez máis pequenas.' },
    'warm-eight': { title: 'O oito tombado', prompt: 'Desde o centro, unha volta grande a un lado e outra ao outro, sen parar.' },
  },
  en: {
    'crit-b': { title: 'Letter b (as in boat)', prompt: 'Draw the tall line down first, then the belly to the right.' },
    'crit-d': { title: 'Letter d (as in drum)', prompt: 'Make the round belly first, then the tall line on the right.' },
    'crit-p': { title: 'Letter p (as in pear)', prompt: 'Draw the long stem straight down first, then the round head at the top.' },
    'crit-q': { title: 'Letter q (as in queen)', prompt: 'Round belly on the left first, then the long tail straight down on the right.' },
    'crit-m': { title: 'Letter m (as in moon)', prompt: 'One small stem and two smooth hills in a row.' },
    'crit-n': { title: 'Letter n (as in nest)', prompt: 'One small stem and ONE hill. Letter m has two; letter n has one.' },
    'crit-u': { title: 'Letter u (as in umbrella)', prompt: 'A u is a cup that opens up; an n is a bridge that opens down.' },
    'crit-a': { title: 'Letter a (as in apple)', prompt: 'Start top right, trace the circle all the way round, and pull down the line.' },
    'crit-e': { title: 'Letter e (as in egg)', prompt: 'Draw the middle bar across first, then loop around to the top.' },
    'crit-s': { title: 'Letter s (as in sun)', prompt: 'Curve left at the top and swing back along the bottom like a snake.' },
    'crit-z': { title: 'Letter z (as in zebra)', prompt: 'Line across the top, slant down, then line across the bottom.' },
    'crit-g': { title: 'Letter g (as in goat)', prompt: 'Trace the belly like letter a, then curl the tail down and to the left.' },
    'warm-waves': { title: 'Ocean waves', prompt: 'Glide up and down gently like waves on the water.' },
    'warm-loops': { title: "Lúa's loops", prompt: 'Make smooth upward loops without lifting the pencil.' },
    'warm-zigzag': { title: 'Mountain peaks', prompt: 'Go up and down making sharp peaks. Pause briefly at every point.' },
    'warm-bridges': { title: "Lúa's bridges", prompt: 'Round arches touching the baseline and rising again, one after another.' },
    'warm-spiral': { title: "Lúa's snail", prompt: 'Spiral inward without lifting the pencil, making smaller turns.' },
    'warm-eight': { title: 'Lazy eight', prompt: 'Start in the center: one big loop to the left, then one to the right.' },
  },
  ca: {
    'crit-b': { title: 'Lletra b (de vaixell)', prompt: 'El pal baixa primer, i després la panxa cap a la dreta.' },
    'crit-d': { title: 'Lletra d (de dau)', prompt: 'La panxa rodona va primer, i el pal alt a la dreta.' },
    'crit-p': { title: 'Lletra p (de pilota)', prompt: 'El pal baixa llarg cap avall, i el cap rodó a dalt.' },
    'crit-q': { title: 'Lletra q (de formatge)', prompt: 'Primer la panxa a l’esquerra, i després el pal llarg baixa per la dreta.' },
    'crit-m': { title: 'Lletra m (de moto)', prompt: 'Un palet i dues muntanyetes seguides.' },
    'crit-n': { title: 'Lletra n (de núvol)', prompt: 'Un palet i UNA sola muntanyeta. La m en té dues; la n, una.' },
    'crit-u': { title: 'Lletra u (de raïm)', prompt: 'La u és un got: s’obre amunt. La n és un pont: s’obre avall.' },
    'crit-a': { title: 'Lletra a (d’aigua)', prompt: 'Comença amunt a la dreta, fes la volta sencera i baixa el palet.' },
    'crit-e': { title: 'Lletra e (d’estrella)', prompt: 'Primer la ratlleta del mig, i després dones la volta cap amunt.' },
    'crit-s': { title: 'Lletra s (de sol)', prompt: 'Surt cap a l’esquerra per dalt i torna cap a l’esquerra per baix, com una serp.' },
    'crit-z': { title: 'Lletra z (de sabata)', prompt: 'Una ratlla a dalt, baixes en diagonal i una altra ratlla a baix.' },
    'crit-g': { title: 'Lletra g (de gat)', prompt: 'La panxa com la de la a, i a baix una cueta que es corba cap a l’esquerra.' },
    'warm-waves': { title: 'Onades del mar', prompt: 'Puja i baixa suau com les onades del mar.' },
    'warm-loops': { title: 'Bucles de Lúa', prompt: 'Fes girs cap amunt sense aixecar el llapis.' },
    'warm-zigzag': { title: 'Muntanyes punxegudes', prompt: 'Puja i baixa fent pics. Atura’t en sec a cada punta.' },
    'warm-bridges': { title: 'Els ponts de Lúa', prompt: 'Arcs rodons que toquen a terra i tornen a pujar, un rere l’altre.' },
    'warm-spiral': { title: 'El cargol de Lúa', prompt: 'Dona voltes cap endins sense aixecar el llapis, cada cop més petites.' },
    'warm-eight': { title: 'El vuit tombat', prompt: 'Des del centre, una volta gran a un costat i una altra a l’altre, sense parar.' },
  },
};

export function writingCopyFor(item: WritingItem, lang: UiLang): WritingCopy {
  const byId = COPY[lang]?.[item.id] ?? COPY.es[item.id];
  return byId ?? { title: item.title, prompt: item.prompt };
}
