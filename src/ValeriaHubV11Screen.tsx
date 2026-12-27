// ============================================================================
// Valeria+ · Hub de terapias en cuadrícula (v11) — Sprint 3.1
//
// Responde al feedback del piloto: «el uso se hace muy engorroso y hay mucho
// texto». Frente al hub de la v10.2, aquí:
//
//   · Las tarjetas NO llevan subtítulo. Los ~718 caracteres de prosa que había
//     repartidos entre las siete tarjetas se han reubicado al `refCard` de cada
//     bloque (ValeriaBlockListScreen), donde se leen justo antes de usarlo.
//   · La cuadrícula de 2 columnas sustituye a la lista vertical: 7 tarjetas de
//     ~110 px pasan a 4 filas de ~132 px.
//   · Recordatorios, calidad de voz y acceso profesional ya no viven aquí:
//     están en la pestaña Ajustes, a un toque desde cualquier punto.
//
// Lo que NO cambia, y es deliberado:
//   · La app no ordena, recomienda ni autoselecciona bloques. El juez clínico
//     sigue siendo el adulto; un "hub inteligente" sería un cambio de clase
//     regulatoria, no de interfaz.
//   · El consentimiento del módulo TEA sigue siendo puerta obligatoria antes
//     de la primera entrada, con el mismo texto y la misma persistencia.
//   · Si la ficha activa indica audífono o implante, el Test de Ling sigue
//     yendo antes del player (esa regla vive en la lista y en el player).
// ============================================================================
import { ObjetivoCasaCard } from './ValeriaObjetivos/ObjetivoCasaCard';
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, Pressable, SectionList, StyleSheet, Modal } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { V, STORAGE_KEYS } from './valeriaTheme';
import { BLOCKS, BLOCK_ORDER, BlockKey } from './valeriaBlocks';
import { WRITING_EXERCISES } from './valeriaWritingBank';
import { AR_CATALOG_COUNT } from './ValeriaArCatalogScreen';
import { pairsForLocale } from './valeriaPairBanks';
import { semanticForLocale } from './valeriaSemanticBanks';
import { getLocale } from './valeriaLocale';
import { ValeriaBlockTile } from './ValeriaBlockTile';
import { PressableScale } from 'pressto';
import { ScreenHeader } from './ui/ScreenHeader';
import { BlockIcon, BlockIconName } from './ValeriaBlockIcons';
import { ValeriaAwardsSheet } from './ValeriaAwardsSheet';
import { ValeriaCatInteractiveCard } from './components/lua/ValeriaCatInteractiveCard';
import { LuaInventoryState } from './types/valeriaLua';
import { loadLuaInventory, createDefaultLuaInventory, checkAndUnlockItems } from './services/valeriaLuaInventory';
import { loadGame, GameState } from './valeriaGamification';
import { AUDITORY_INTEGRATION_ACTIVITIES } from './ValeriaSensory';
import { useT, UiStrings } from './i18n';
import { LUA_ACTIVITY_COUNT } from './AventurasLua';
import { STEAM_WORLDS } from './steam/worlds';
import { FONT } from './ui/fonts';
import { loadThisWeek, ThisWeek } from './valeriaFollowUp';
import { EstaSemanaCard } from './ValeriaCartera/EstaSemanaCard';

// La tarjeta del hub cuenta actividades JUGABLES. Anunciar «6 actividades» con
// cuatro en «Próximamente» es prometer de más en la única pantalla desde la que
// el adulto decide qué prescribir.
const SENSORY_AVAILABLE_COUNT = AUDITORY_INTEGRATION_ACTIVITIES.filter((a) => a.isAvailable).length;

interface Tile {
  key: string;
  icon: BlockIconName;
  title: string;
  /** Una línea en la tarjeta: de qué va el bloque. */
  desc: string;
  /** El detalle clínico completo (protocolo, técnica, límites). No cabe en la
   *  tarjeta, así que el lector de pantalla es la única vía a él. */
  hint: string;
  a11y: string;
  bg: string;
  fg: string;
  meta?: string;
  progress?: number;
  onPress: () => void;
}

export const ValeriaHubV11Screen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const t = useT();
  const [counts, setCounts] = useState<Record<BlockKey, number>>({
    audicion: BLOCKS.audicion.meta.length,
    lenguaje: BLOCKS.lenguaje.meta.length,
    tea: BLOCKS.tea.meta.length,
    dislexia: BLOCKS.dislexia.meta.length,
    atencion: BLOCKS.atencion.meta.length,
  });
  const [game, setGame] = useState<GameState | null>(null);
  const [inventory, setInventory] = useState<LuaInventoryState>(createDefaultLuaInventory);
  const [awardsOpen, setAwardsOpen] = useState(false);
  const [teaConsentOk, setTeaConsentOk] = useState(false);
  const [teaConsentOpen, setTeaConsentOpen] = useState(false);
  // «Esta semana te toca»: solo hay tarjeta si el profesional ha mandado una pauta.
  const [thisWeek, setThisWeek] = useState<ThisWeek | null>(null);

  // Los badges muestran lo prescrito. Se releen AL RECIBIR EL FOCO, no solo al
  // montar: el adulto vuelve aquí después de cambiar la prescripción en
  // BlockList y un badge obsoleto contradiría lo que acaba de guardar.
  const refresh = useCallback(async () => {
    try {
      const next = {} as Record<BlockKey, number>;
      for (const key of BLOCK_ORDER) {
        const b = BLOCKS[key];
        const raw = await AsyncStorage.getItem(b.storageKey);
        const p = raw ? JSON.parse(raw) : null;
        next[key] = Array.isArray(p) && p.length === b.meta.length
          ? p.filter(Boolean).length
          : b.meta.length; // sin prescripción guardada = todo activo
      }
      setCounts(next);
      setTeaConsentOk((await AsyncStorage.getItem(STORAGE_KEYS.teaConsent)) === 'ok');
    } catch (e) { /* noop */ }
    try { setThisWeek(await loadThisWeek()); } catch (e) { setThisWeek(null); }
    try {
      const g = await loadGame();
      setGame(g);
      const { inventory: inv } = await checkAndUnlockItems(g, await loadLuaInventory());
      setInventory(inv);
    } catch (e) { /* noop */ }
  }, []);

  useEffect(() => {
    void refresh();
    return navigation.addListener('focus', () => { void refresh(); });
  }, [navigation, refresh]);

  const openBlock = (key: BlockKey) => navigation.navigate('BlockList', { block: key });

  // Puerta del módulo TEA: el encuadre del Quiebre Pragmático se acepta UNA vez
  // y queda persistido. Idéntico a la v10.2.
  const openTea = () => {
    if (!teaConsentOk) { setTeaConsentOpen(true); return; }
    openBlock('tea');
  };
  const acceptTeaConsent = async () => {
    try { await AsyncStorage.setItem(STORAGE_KEYS.teaConsent, 'ok'); } catch (e) { /* noop */ }
    setTeaConsentOk(true);
    setTeaConsentOpen(false);
    openBlock('tea');
  };

  const metaFor = (key: BlockKey) => `${counts[key]} / ${BLOCKS[key].meta.length}`;
  const progressFor = (key: BlockKey) => counts[key] / Math.max(BLOCKS[key].meta.length, 1);

  // [Sprint 4.1] El badge NO se anuncia solo: al poner `accessibilityLabel` en
  // el Pressable, el árbol de accesibilidad deja de leer los Text hijos. Sin
  // esto, quien usa lector de pantalla oiría "Abrir terapias de audición" y
  // perdería el dato de cuántas hay prescritas —justo la información que la
  // v11 dejó como único texto de la tarjeta—. Se compone con claves i18n que
  // ya existían (`therapiesBadge`, `activeBadge`), sin inventar cadenas nuevas.
  const a11yFor = (key: BlockKey, base: string) =>
    `${base}. ${t.hub.therapiesBadge(BLOCKS[key].meta.length)}, ${t.hub.activeBadge(counts[key])}.`;

  const tiles: Tile[] = [
    // Integración Sensorial ABRE el hub. Decisión de Frank del 21/8/2026: es el
    // bloque que se prescribe antes de que el niño pueda sostener el resto —si
    // la aspiradora le desborda, no hay sesión de pares mínimos que valga— y la
    // primera tarjeta es la que se ve sin desplazar.
    {
      key: 'sensory',
      desc: t.hub.sensoryBrief,
      icon: 'sensory',
      title: t.hub.sensoryTitle,
      hint: t.hub.sensorySub,
      a11y: t.hub.sensoryA11y(SENSORY_AVAILABLE_COUNT),
      bg: V.color.primaryLight,
      fg: V.color.primaryDark,
      meta: t.hub.sensoryBadge(SENSORY_AVAILABLE_COUNT),
      onPress: () => navigation.navigate('SensoryBlockList'),
    },
    // Y Aventuras con Lúa va INMEDIATAMENTE DETRÁS. Decisión de Frank del
    // 3/9/2026: es la puerta de entrada por edad (0-2 … 7-10), así que la
    // familia que abre la app se encuentra primero con qué regular y después
    // con qué hacer hoy, antes que con los bloques por patología.
    {
      key: 'aventuras_lua',
      desc: t.hub.luaBrief,
      icon: 'lua',
      title: t.hub.luaTitle,
      hint: t.hub.luaSub,
      a11y: t.hub.luaA11y(LUA_ACTIVITY_COUNT),
      bg: '#e6f4f6',
      fg: '#0d7685',
      meta: t.hub.luaBadge(LUA_ACTIVITY_COUNT),
      onPress: () => navigation.navigate('AventurasLuaHub'),
    },
    // Los dos contadores van por VARIEDAD, no por el banco castellano. Decían
    // «15 pares» en cualquier lengua: en euskera había 5 detrás de esa tarjeta y
    // en galego 13. El número que promete la tarjeta y el que hay dentro tienen
    // que ser el mismo, y esto no lo caza `check-variety-branches` —no hay un
    // `*_GL` a la vista, solo el banco base importado— ni el typecheck. Se vio
    // mirando una captura de la app en galego (6/9/2026).
    {
      key: 'pairs', desc: t.hub.pairsBrief, icon: 'pairs', title: t.hub.pairsTitle, hint: t.hub.pairsSub, a11y: t.hub.pairsA11y,
      bg: '#ede4fc', fg: '#7c4fd0', meta: t.hub.pairsBadge(pairsForLocale(getLocale()).length),
      onPress: () => navigation.navigate('MinimalPairs'),
    },
    {
      key: 'semantic', desc: t.hub.semanticBrief, icon: 'semantic', title: t.hub.semanticTitle, hint: t.hub.semanticSub, a11y: t.hub.semanticA11y,
      bg: '#d6f5f2', fg: V.color.primaryDark, meta: t.hub.semanticBadge(semanticForLocale(getLocale()).scenarios.length),
      onPress: () => navigation.navigate('SemanticExpansion'),
    },
    {
      key: 'audicion', desc: t.hub.hearingBrief, icon: BLOCKS.audicion.icon, title: t.hub.hearingTitle, hint: t.hub.hearingSub, a11y: a11yFor('audicion', t.hub.hearingA11y),
      bg: BLOCKS.audicion.accentBg, fg: BLOCKS.audicion.accentFg, meta: metaFor('audicion'), progress: progressFor('audicion'), onPress: () => openBlock('audicion'),
    },
    {
      key: 'lenguaje', desc: t.hub.languageBrief, icon: BLOCKS.lenguaje.icon, title: t.hub.languageTitle, hint: t.hub.languageSub, a11y: a11yFor('lenguaje', t.hub.languageA11y),
      bg: BLOCKS.lenguaje.accentBg, fg: BLOCKS.lenguaje.accentFg, meta: metaFor('lenguaje'), progress: progressFor('lenguaje'), onPress: () => openBlock('lenguaje'),
    },
    {
      key: 'tea', desc: t.hub.autismBrief, icon: BLOCKS.tea.icon, title: t.hub.autismTitle, hint: t.hub.autismSub, a11y: a11yFor('tea', t.hub.autismA11y),
      bg: BLOCKS.tea.accentBg, fg: BLOCKS.tea.accentFg, meta: metaFor('tea'), progress: progressFor('tea'), onPress: openTea,
    },
    {
      key: 'dislexia', desc: t.hub.dyslexiaBrief, icon: BLOCKS.dislexia.icon, title: t.hub.dyslexiaTitle, hint: t.hub.dyslexiaSub, a11y: a11yFor('dislexia', t.hub.dyslexiaA11y),
      bg: BLOCKS.dislexia.accentBg, fg: BLOCKS.dislexia.accentFg, meta: metaFor('dislexia'), progress: progressFor('dislexia'), onPress: () => openBlock('dislexia'),
    },
    {
      key: 'atencion', desc: t.hub.attentionBrief, icon: BLOCKS.atencion.icon, title: t.hub.attentionTitle, hint: t.hub.attentionSub, a11y: a11yFor('atencion', t.hub.attentionA11y),
      bg: BLOCKS.atencion.accentBg, fg: BLOCKS.atencion.accentFg, meta: metaFor('atencion'), progress: progressFor('atencion'), onPress: () => openBlock('atencion'),
    },
    // La Pizarra Mágica va junto a Dislexia porque es su continuación motora:
    // el mismo par crítico b/d que se discrimina en pantalla se traza aquí.
    {
      key: 'writing', desc: t.hub.writingBrief, icon: 'pencil', title: t.hub.writingTitle,
      hint: t.hub.writingSub, a11y: t.hub.writingA11y(WRITING_EXERCISES.length),
      bg: '#fdf0e2', fg: '#c2701f', meta: t.hub.writingBadge(WRITING_EXERCISES.length),
      onPress: () => navigation.navigate('Writing'),
    },
    // Construye con Lúa: los quince mundos STEAM (plan §4 R5) en UNA tarjeta,
    // al final de la rejilla y antes de la RA. Decisión de Frank del 2/11/2026:
    // los bloques de siempre no se desplazan ni se esconden. Los mundos y el
    // perfil de adaptación viven en su propia pantalla (SteamWorlds).
    {
      key: 'steam', desc: t.steam.hubTileDesc, icon: 'world_path', title: t.steam.hubTileTitle,
      hint: t.steam.hubTileHint, a11y: t.steam.hubTileA11y(STEAM_WORLDS.length),
      bg: V.color.primaryLight, fg: V.color.primaryDark, meta: t.steam.hubTileMeta(STEAM_WORLDS.length),
      onPress: () => navigation.navigate('SteamWorlds'),
    },
    // La RA cierra la rejilla. La sonda nativa de cámara (síncrona) ya no corre
    // aquí, en el arranque: la hace el catálogo al abrirse (valeriaArBridge la cachea).
    // Desde el 8/11/2026 la RA es el catálogo por sets: casi todo se juega con
    // el botón del adulto, así que la tarjeta sale siempre. Lo que necesita la
    // cámara se marca y se desactiva dentro del catálogo si no hay host nativo.
    {
      key: 'ar', desc: t.hub.arBrief, icon: 'ar', title: t.hub.arTitle, hint: t.hub.arSub, a11y: t.hub.arA11y(AR_CATALOG_COUNT),
      bg: '#e6f9f8', fg: V.color.primaryDark, meta: t.hub.therapiesBadge(AR_CATALOG_COUNT),
      onPress: () => navigation.navigate('ArCatalog'),
    } as Tile,
  ];

  // Cuatro grupos con nombre: el adulto que entra por primera vez lee de qué
  // va cada parte antes de elegir. El orden de las decisiones de Frank se
  // mantiene: Aventuras con Lúa abre y Adaptación a sonidos va detrás (Frank,
  // 8/11/2026); la RA cierra.
  const GROUPS: { title: string; keys: string[] }[] = [
    { title: t.hub.sectionStart, keys: ['aventuras_lua', 'sensory'] },
    { title: t.hub.sectionSpeech, keys: ['pairs', 'semantic', 'audicion', 'lenguaje', 'tea'] },
    { title: t.hub.sectionReading, keys: ['dislexia', 'atencion', 'writing'] },
    { title: t.hub.sectionBuild, keys: ['steam', 'ar'] },
  ];
  const placed = new Set(GROUPS.flatMap((g) => g.keys));
  const sections = GROUPS.map((g, i) => ({
    title: g.title,
    data: [
      ...g.keys.map((k) => tiles.find((tl) => tl.key === k)).filter((tl): tl is Tile => !!tl),
      ...(i === GROUPS.length - 1 ? tiles.filter((tl) => !placed.has(tl.key)) : []),
    ],
  })).filter((sec) => sec.data.length > 0);

  return (
    <View style={s.flex}>
      <ScreenHeader
        onBack={() => navigation.getParent()?.goBack()}
        backLabel={t.common.back}
        kicker="valeria+"
        title={t.hub.title}
        subtitle={t.hub.subtitle}
        mascot={false}
      />
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.key}
        contentContainerStyle={s.grid}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={(
          <View style={s.stripWrap}>
            {/* Lúa, la gata interactiva: caricia, pescadito, ánimo y armario,
                espejados en el periférico (CLAUDE.md, 5b). No se quita. */}
            <ValeriaCatInteractiveCard
              inventory={inventory}
              game={game}
              onInventoryChange={setInventory}
              onOpenAwards={() => setAwardsOpen(true)}
              size={64}
            />
            {thisWeek ? (
              <View style={s.weekGap}>
                <EstaSemanaCard
                  data={thisWeek}
                  onPress={() => navigation.navigate('FollowUp')}
                  onStartToday={() => navigation.navigate('HomeRoutine', { tab: 'today' })}
                />
              </View>
            ) : (
              <View style={s.weekGap}>
                <Pressable
                  onPress={() => navigation.navigate('HomeRoutine', { tab: 'today' })}
                  accessibilityRole="button"
                  accessibilityLabel={t.homeRoutine.title}
                  style={s.academy}
                >
                  <View style={[s.academyIcon, { backgroundColor: V.color.primaryLight }]}>
                    <BlockIcon name="sensory" color={V.color.primaryDark} size={22} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={s.academyTitle}>{t.homeRoutine.tabs.today}</Text>
                    <Text style={s.academyMeta} numberOfLines={2}>{t.homeRoutine.subtitle}</Text>
                  </View>
                  <Text style={s.academyChev}>›</Text>
                </Pressable>
              </View>
            )}
            <ObjetivoCasaCard navigation={navigation} />
          </View>
        )}
        renderSectionHeader={({ section }) => (
          <Text style={s.section} role="heading">{section.title}</Text>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }) => (
          <ValeriaBlockTile
            index={index}
            icon={item.icon}
            title={item.title}
            accentBg={item.bg}
            accentFg={item.fg}
            meta={item.meta}
            description={item.desc}
            progress={item.progress}
            accessibilityLabel={item.a11y}
            accessibilityHint={item.hint}
            onPress={item.onPress}
          />
        )}
      />

      {/* La colección de premios. Sin PIN: XP, racha e insignias son
          motivación, no dato clínico, y el niño tiene que poder mirarlas. */}
      <ValeriaAwardsSheet
        open={awardsOpen}
        game={game}
        onClose={() => setAwardsOpen(false)}
        onInventoryChange={setInventory}
      />

      {/* Consentimiento informado del módulo TEA (Quiebre Pragmático). Mismo
          texto, misma persistencia y misma obligatoriedad que en la v10.2. */}
      <TeaConsentModal
        open={teaConsentOpen}
        t={t}
        onAccept={acceptTeaConsent}
        onDismiss={() => setTeaConsentOpen(false)}
      />
    </View>
  );
};

const TeaConsentModal: React.FC<{
  open: boolean; t: UiStrings; onAccept: () => void; onDismiss: () => void;
}> = ({ open, t, onAccept, onDismiss }) => (
  <Modal visible={open} transparent animationType="fade" onRequestClose={onDismiss}>
    <View style={s.consentOverlay}>
      <View style={s.consentCard}>
        <View style={s.consentIcon}><BlockIcon name="autism" color={V.color.primaryDark} size={38} /></View>
        <Text style={s.consentTitle}>{t.hub.teaConsentTitle}</Text>
        <Text style={s.consentTxt}>
          {t.hub.teaConsentBody1}
          <Text style={s.consentStrong}>{t.hub.teaConsentBreak}</Text>
          {t.hub.teaConsentBody2}
        </Text>
        <View style={s.consentList}>
          <Text style={s.consentItem}>{t.hub.teaConsentItem1}</Text>
          <Text style={s.consentItem}>{t.hub.teaConsentItem2}</Text>
          <Text style={s.consentItem}>{t.hub.teaConsentItem3}</Text>
          <Text style={s.consentItem}>{t.hub.teaConsentItem4}</Text>
        </View>
        <Pressable onPress={onAccept} style={s.consentAccept}
          accessibilityRole="button" accessibilityLabel={t.hub.teaConsentAcceptA11y}>
          <Text style={s.consentAcceptTxt}>{t.hub.teaConsentAccept}</Text>
        </Pressable>
        <Pressable onPress={onDismiss} accessibilityRole="button" accessibilityLabel={t.hub.teaConsentLater}>
          <Text style={s.consentCancel}>{t.hub.teaConsentLater}</Text>
        </Pressable>
      </View>
    </View>
  </Modal>
);

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#fff8ec' }, // crema cálido del rediseño
  header: {
    backgroundColor: V.color.primary, paddingTop: V.space.md, paddingHorizontal: V.space.xl,
    paddingBottom: V.space.lg, borderBottomLeftRadius: 28, borderBottomRightRadius: 28,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: V.space.md },
  backPill: {
    backgroundColor: 'rgba(255,255,255,.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,.32)',
    borderRadius: 11, paddingHorizontal: 11, paddingVertical: 5,
  },
  backPillTxt: { fontFamily: FONT.bodyBlack,color: '#fff', fontSize: 12 },
  chips: { flexDirection: 'row', gap: V.space.sm, marginTop: V.space.md, flexWrap: 'wrap' },
  gameChip: {
    backgroundColor: 'rgba(255,255,255,.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,.32)',
    borderRadius: 11, paddingHorizontal: 10, paddingVertical: 5,
  },
  gameChipTxt: { fontFamily: FONT.bodyBlack,color: '#fff', fontSize: 12 },
  headerTitle: { fontFamily: FONT.bodyBlack,...V.type.display, color: '#fff', letterSpacing: -0.4 },

  headerSub: { fontFamily: FONT.bodyBlack,...V.type.body, color: 'rgba(255,255,255,.9)', marginTop: V.space.xs },
  // El colchón inferior deja respirar la última fila por encima de la barra
  // de pestañas, que mide 58 px.
  grid: { paddingHorizontal: V.space.lg, paddingTop: V.space.lg, paddingBottom: 88 },

  stripWrap: { marginTop: V.space.lg, marginBottom: V.space.lg },
  weekGap: { marginTop: V.space.lg },

  academy: {
    flexDirection: 'row', alignItems: 'center', gap: V.space.md, backgroundColor: V.color.card,
    borderWidth: 1, borderColor: V.color.border, borderRadius: V.radius.card,
    padding: V.space.md, marginTop: V.space.xs, minHeight: V.touchMin, ...V.shadow.card,
  },
  academyIcon: {
    width: V.touchMin, height: V.touchMin, borderRadius: V.radius.field,
    backgroundColor: '#eef0ff', alignItems: 'center', justifyContent: 'center',
  },
  academyGlyph: { fontSize: 22 },
  academyTitle: { fontFamily: FONT.bodyBlack,...V.type.title, color: V.color.textPrimary },
  academyMeta: { fontFamily: FONT.bodyBlack,...V.type.caption, color: V.color.textMuted, marginTop: 2 },
  bar: { height: 6, borderRadius: 3, backgroundColor: '#eef0ff', marginTop: V.space.sm, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3, backgroundColor: '#5b6ee0' },
  academyChev: { fontFamily: FONT.display,fontSize: 20, color: V.color.textMuted },
  section: { fontFamily: FONT.bodyBlack, fontSize: 13, letterSpacing: 1.2, textTransform: 'uppercase', color: V.color.textSecondary, marginTop: 18, marginBottom: 10, marginLeft: 4 },
  luaHello: { alignItems: 'center', marginBottom: 8 },
  headActions: { flexDirection: 'row', gap: 10 },
  headBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', borderBottomWidth: 4, borderBottomColor: 'rgba(0,0,0,0.15)' },

  consentOverlay: { flex: 1, backgroundColor: 'rgba(11,18,32,.72)', alignItems: 'center', justifyContent: 'center', padding: V.space.xl },
  consentCard: { width: '100%', maxWidth: 380, backgroundColor: '#fff', borderRadius: 24, padding: 22 },
  consentIcon: { alignItems: 'center' },
  consentTitle: { fontFamily: FONT.display,fontSize: 19, color: V.color.textPrimary, textAlign: 'center', marginTop: V.space.sm },
  consentTxt: { fontFamily: FONT.bodyBlack,...V.type.body, lineHeight: 19, color: V.color.textSecondary, marginTop: V.space.sm, textAlign: 'center' },
  consentStrong: { fontFamily: FONT.bodyBlack,  },
  consentList: { marginTop: V.space.md, backgroundColor: V.color.pageBg, borderRadius: 14, padding: 13, gap: V.space.sm },
  consentItem: { fontFamily: FONT.bodyBlack,fontSize: 12.5, color: V.color.textPrimary, lineHeight: 17 },
  consentAccept: { marginTop: V.space.lg, backgroundColor: V.color.primary, borderRadius: 14, paddingVertical: 14, alignItems: 'center', ...V.shadow.button },
  consentAcceptTxt: { fontFamily: FONT.bodyBlack,color: '#fff', ...V.type.title },
  consentCancel: { fontFamily: FONT.bodyBlack,textAlign: 'center', color: V.color.textMuted, ...V.type.body, marginTop: V.space.md },
});

export default ValeriaHubV11Screen;
