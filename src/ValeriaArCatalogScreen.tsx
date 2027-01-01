// Realidad Aumentada · catálogo por sets (docs/PENDIENTE-REFACTORIZACION-AR.md,
// 8/11/2026). Sustituye al menú de AR-1…AR-6. Tres modalidades: Solo Lúa,
// cada set por su cuenta y cada set con Lúa. Desde el 27/12/2026 son los quince
// sets v2.0 y «¿Qué set es?» abre el que la cámara reconozca por sus marcas.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useT } from './i18n';
import { ScreenHeader } from './ui/ScreenHeader';
import { ListRow } from './ui/ListRow';
import { V } from './valeriaTheme';
import { getUiLang } from './valeriaUiLang';
import { WORLD_ICON } from './steam/worldIcons';
import { FONT } from './ui/fonts';
import { canOpenArScene, openArScene } from './valeriaArBridge';
import { buildArFindSpec, buildArStickersSpec } from './steam/arScenes';
import './steam/arStickerVoice';
import { startArStickerLua } from './steam/arStickerLua';
import { AR_TAP_ACTIVITIES } from './steam/arActivities';
import { arStickerLabels } from './steam/arStickerLabels';
import type { SteamArMode, SteamWorldId } from './steam/types';

const SETS = AR_TAP_ACTIVITIES.filter((x) => x.group === 'SET');

/** Total de actividades del catálogo (con «Pegatinas vivas»): lo usa la tarjeta del hub. */
export const AR_CATALOG_COUNT = 1 + AR_TAP_ACTIVITIES.filter((x) => x.group === 'LUA').length
  + SETS.length * 2;

export const ValeriaArCatalogScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const t = useT();
  const lang = getUiLang();
  const [finding, setFinding] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  let row = 0;

  const find = async () => {
    if (finding) return;
    if (!canOpenArScene()) { setNote(t.ar.sceneUnavailable); return; }
    setFinding(true);
    setNote(null);
    const res = await openArScene(buildArFindSpec(lang, { title: t.ar.catFind, closeLabel: t.ar.sceneClose, markHint: t.ar.sceneMark }), () => {});
    setFinding(false);
    const id = res.target === 'LUA' ? 'L02' : res.target;
    if (res.outcome === 'found' && id) navigation.navigate('ArActivity', { id, mode: 'SET_SOLO' });
    else if (res.outcome === 'denied') setNote(t.ar.sceneDenied);
    else setNote(res.outcome === 'aborted' || res.outcome === 'completed' ? t.ar.catFindNone : t.ar.sceneUnavailable);
  };

  const playStickers = async () => {
    if (finding) return;
    if (!canOpenArScene()) { setNote(t.ar.sceneUnavailable); return; }
    setFinding(true);
    setNote(null);
    const lua = startArStickerLua();
    const res = await openArScene(buildArStickersSpec(lang, {
      title: t.ar.catStickers, closeLabel: t.ar.sceneClose, markHint: t.ar.stkHint, stickers: arStickerLabels(t),
    }), lua.onEvent);
    lua.close();
    setFinding(false);
    if (res.outcome === 'denied') setNote(t.ar.sceneDenied);
    else if (res.outcome === 'unavailable') setNote(t.ar.sceneUnavailable);
  };

  // Solo se dice «cámara» donde la cámara confirma algún paso.
  const confirms = (act: (typeof AR_TAP_ACTIVITIES)[number]) => (act.events.some((e) => e.auto) ? t.ar.catAuto : t.ar.catTap);

  const setRows = (mode: SteamArMode) => SETS.map((act) => (
    <ListRow key={`${mode}-${act.id}`} index={row++} icon={WORLD_ICON[act.id as SteamWorldId]}
      title={`${act.id} · ${act.title[lang]}`}
      subtitle={`${act.summary[lang]}\n${confirms(act)} · ${t.steam.luaSoloAges(act.ages)}`}
      accessibilityLabel={t.ar.catRowA11y(act.title[lang])}
      onPress={() => navigation.navigate('ArActivity', { id: act.id, mode })} />
  ));

  return (
    <View style={s.root}>
      <ScreenHeader onBack={() => navigation.goBack()} backLabel={t.steam.back}
        icon="ar" title={t.hub.arTitle} subtitle={t.ar.catSub} />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <ListRow index={row++} icon="play" title={t.ar.catStickers} subtitle={t.ar.catStickersSub}
          accessibilityLabel={t.ar.catStickers} onPress={() => { void playStickers(); }} />
        <ListRow index={row++} icon="ar" title={t.ar.catFind} subtitle={t.ar.catFindSub}
          accessibilityLabel={t.ar.catFind} onPress={() => { void find(); }} />
        {note && <Text style={s.note}>{note}</Text>}

        <Text style={s.section}>{t.ar.catLuaSolo}</Text>
        {/* Las dos actividades de cámara FRONTAL (L01 y L07) ya no se ofrecen aquí
            (Frank, 10/11/2026): la RA se juega con la cámara trasera y los sets, y su
            Prueba de Aptitud cerraba el paso en teléfonos capaces. El código sigue. */}
        {AR_TAP_ACTIVITIES.filter((x) => x.group === 'LUA').map((act) => (
          <ListRow key={act.id} index={row++} icon="lua"
            title={act.title[lang]}
            subtitle={`${act.summary[lang]}\n${confirms(act)} · ${t.steam.luaSoloAges(act.ages)}`}
            accessibilityLabel={t.ar.catRowA11y(act.title[lang])}
            onPress={() => navigation.navigate('ArActivity', { id: act.id })} />
        ))}

        <Text style={s.section}>{t.ar.catSets}</Text>
        {setRows('SET_SOLO')}

        <Text style={s.section}>{t.ar.catSetsLua}</Text>
        {setRows('SET_WITH_LUA')}
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: V.color.pageBg },
  scroll: { padding: V.space.lg, paddingBottom: 48 },
  section: { fontFamily: FONT.bodyBlack, fontSize: 12, color: V.color.textSecondary, letterSpacing: 0.6, marginTop: V.space.lg, marginBottom: V.space.sm },
  note: { fontFamily: FONT.bodyBlack, fontSize: 13.5, lineHeight: 19, color: V.color.textPrimary, marginTop: V.space.xs },
});

export default ValeriaArCatalogScreen;
