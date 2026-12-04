// ============================================================================
// Valeria+ · Cartera · ficha de un paciente (1/12/2026)
//
// Alias y edad (lo único que la cartera guarda del niño), la pauta por módulo
// (0 a 14 veces por semana), la próxima revisión, la nota para la familia y el
// botón «Generar pase»: un solo QR con todo. Debajo, lo que la familia devuelve
// en sus informes: gráfico semanal de lo hecho frente a lo pautado, sus notas y
// el historial de pases. «Vincular» enseña el QR del profesional si el paciente
// aún no está vinculado; «Quitar de la cartera» pide confirmación.
// ============================================================================
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import Reanimated from 'react-native-reanimated';
import { BarChart } from 'react-native-gifted-charts';
import { BookmarkPlus, FileText, Link2, Minus, Plus, QrCode, Share2, Trash2, X } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { ScreenHeader } from '../ui/ScreenHeader';
import { enterAt } from '../ui/motion';
import { notify } from '../ui/notify';
import { useT } from '../i18n';
import { Button } from '../components/ui/button';
import { Text as UiText } from '../components/ui/text';
import { ValeriaQRCode } from '../ValeriaQRCode';
import { FOLLOW_AREAS, FollowArea } from '../valeriaFollowUp';
import { PASE_NOTE_MAX } from '../valeriaCarteraCodec';
import {
  ALIAS_MAX, BUILT_IN_PAUTA_TEMPLATES, BuiltInPautaTemplateId, CarteraEntry, CarteraNota, EDAD_MAX,
  PautaTemplate, addConsultationNote, buildCarteraPatientReportHtml, createProLinkCode, deleteConsultationNote,
  deleteCustomPautaTemplate, generatePase, getCarteraEntry, listConsultationNotes, listCustomPautaTemplates,
  mergedWeeks, removeFromCartera, saveCustomPautaTemplate, savePauta, updatePatientIdentity,
} from '../valeriaCartera';
import { CHART_DONE, CHART_PLANNED, INK, Initial, TEAL, fmtIso, fmtShortYmd, fmtYmd, plusDays, ymdOf } from './carteraUi';

const MAX_PER_WEEK = 14;
type CodeBox = { code: string; url?: string; qrOk: boolean };

const validYmd = (v: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T12:00:00`);
  return !Number.isNaN(d.getTime()) && ymdOf(d) === v;
};

export const CarteraPacienteScreen: React.FC<{ navigation: any; route: { params: { id: string } } }> = ({ navigation, route }) => {
  const t = useT();
  const c = t.cartera;
  const f = t.followUp;
  const { width } = useWindowDimensions();
  const id = route.params.id;

  const [entry, setEntry] = useState<CarteraEntry | null>(null);
  const [missing, setMissing] = useState(false);
  const [alias, setAlias] = useState('');
  const [edad, setEdad] = useState('');
  const [counts, setCounts] = useState<Partial<Record<FollowArea, number>>>({});
  const [reviewDate, setReviewDate] = useState('');
  const [freeDate, setFreeDate] = useState(false);
  const [note, setNote] = useState('');
  const [paseBox, setPaseBox] = useState<CodeBox | null>(null);
  const [linkBox, setLinkBox] = useState<CodeBox | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [askRemove, setAskRemove] = useState(false);
  const [customTpls, setCustomTpls] = useState<PautaTemplate[]>([]);
  const [saveTplOpen, setSaveTplOpen] = useState(false);
  const [tplName, setTplName] = useState('');
  const [proNotes, setProNotes] = useState<CarteraNota[]>([]);
  const [proNoteDraft, setProNoteDraft] = useState('');
  const loadedDraft = useRef(false);

  const load = useCallback(async () => {
    const [e, tpls, pNotes] = await Promise.all([
      getCarteraEntry(id),
      listCustomPautaTemplates(),
      listConsultationNotes(id),
    ]);
    setCustomTpls(tpls);
    setProNotes(pNotes);
    if (!e) { setMissing(true); return; }
    setEntry(e);
    if (!loadedDraft.current) {
      loadedDraft.current = true;
      setAlias(e.alias); setEdad(e.edad);
      setCounts(e.pauta?.c ?? {});
      setReviewDate(e.pauta?.r ?? '');
      setNote(e.pauta?.n ?? '');
    }
  }, [id]);

  useEffect(() => {
    void load();
    return navigation.addListener('focus', () => { void load(); });
  }, [navigation, load]);

  // La pauta se guarda sola un instante después del último cambio: no se pierde al salir.
  useEffect(() => {
    if (!entry || !loadedDraft.current) return;
    const same = JSON.stringify(entry.pauta?.c ?? {}) === JSON.stringify(counts)
      && (entry.pauta?.r ?? '') === reviewDate && (entry.pauta?.n ?? '') === note;
    if (same || (reviewDate && !validYmd(reviewDate))) return;
    const h = setTimeout(() => { void savePauta(id, { c: counts, r: reviewDate, n: note }).then(() => load()); }, 700);
    return () => clearTimeout(h);
  }, [counts, reviewDate, note, entry, id, load]);

  const say = (b: NonNullable<typeof msg>) => { setMsg(b); notify(b.text); };

  const saveIdentity = async () => {
    if (!entry) return;
    if (alias.trim() === entry.alias && edad.trim() === entry.edad) return;
    const ok = await updatePatientIdentity(id, { alias: alias.trim() || entry.alias, edad });
    if (ok) { await load(); notify(c.identitySaved); } else say({ kind: 'err', text: c.saveError });
  };

  const step = (a: FollowArea, d: number) =>
    setCounts((cur) => {
      const v = Math.max(0, Math.min(MAX_PER_WEEK, (cur[a] ?? 0) + d));
      const next = { ...cur };
      if (v > 0) next[a] = v; else delete next[a];
      return next;
    });

  const today = useMemo(() => new Date(), []);
  const quick = [
    { key: '1', label: c.review1, date: ymdOf(plusDays(today, 7)) },
    { key: '2', label: c.review2, date: ymdOf(plusDays(today, 14)) },
    { key: '4', label: c.review4, date: ymdOf(plusDays(today, 28)) },
  ];
  const quickOn = quick.find((q) => q.date === reviewDate && !freeDate)?.key;
  const noDate = !reviewDate && !freeDate;
  const customDate = freeDate || (!!reviewDate && !quickOn);
  const dateInvalid = !!reviewDate && !validYmd(reviewDate);

  const onGenerate = async () => {
    setMsg(null); setPaseBox(null);
    if (dateInvalid) { say({ kind: 'err', text: c.reviewInvalid }); return; }
    const res = await generatePase(id, { c: counts, r: reviewDate, n: note });
    if (!res.ok || !res.code) {
      say({
        kind: 'err',
        text: res.reason === 'no_link' ? c.genNoLink : res.reason === 'empty_plan' ? c.genEmpty
          : res.reason === 'no_pro' ? c.genNoPro : c.saveError,
      });
      return;
    }
    setPaseBox({ code: res.code, url: res.url, qrOk: !!res.qrOk });
    await load();
  };

  const onLink = async () => {
    const res = await createProLinkCode(id);
    if (!res.ok || !res.code) { say({ kind: 'err', text: res.reason === 'no_pro' ? c.genNoPro : c.saveError }); return; }
    setLinkBox({ code: res.code, qrOk: !!res.qrOk });
    await load();
  };

  const onRemove = async () => {
    if (await removeFromCartera(id)) navigation.goBack();
    else say({ kind: 'err', text: c.saveError });
  };

  const applyBuiltInTpl = (tplId: BuiltInPautaTemplateId, countsMap: Partial<Record<FollowArea, number>>) => {
    setCounts({ ...countsMap });
    if (!note.trim()) setNote(c.templateNotes[tplId]);
    notify(c.tplApplied(c.templateNames[tplId]));
  };

  const applyCustomTpl = (tpl: PautaTemplate) => {
    setCounts({ ...tpl.counts });
    if (tpl.note && !note.trim()) setNote(tpl.note);
    notify(c.tplApplied(tpl.name));
  };

  const onSaveTemplate = async () => {
    const res = await saveCustomPautaTemplate({ name: tplName, counts, note });
    if (!res.ok) { say({ kind: 'err', text: c.saveTplErr }); return; }
    setCustomTpls(res.list);
    setTplName('');
    setSaveTplOpen(false);
    say({ kind: 'ok', text: c.saveTplOk });
  };

  const onDeleteTemplate = async (tplId: string) => {
    if (await deleteCustomPautaTemplate(tplId)) {
      setCustomTpls(await listCustomPautaTemplates());
    }
  };

  const onShareHtml = async () => {
    if (!entry) return;
    const html = buildCarteraPatientReportHtml(entry, proNotes, {
      title: c.htmlTitle(entry.alias),
      subtitle: c.htmlSubtitle,
      ageLabel: entry.edad ? c.patientAge(entry.edad) : '',
      reviewLabel: entry.pauta?.r ? c.reviewOn(fmtYmd(entry.pauta.r)) : '',
      planLabel: c.planTitle,
      weeklyLabel: c.chartTitle,
      doneLabel: c.legendDone,
      plannedLabel: c.legendPlanned,
      highlightsLabel: c.htmlHighlightsTitle,
      lingLabel: c.htmlLingLabel,
      familyNotesLabel: c.familyNotesTitle,
      proNotesLabel: c.proNotesTitle,
      emptyText: c.chartEmpty,
      disclaimer: c.htmlDisclaimer,
      areaLabels: f.areas,
      weekShort: fmtShortYmd,
    });
    await Share.share({ title: c.htmlTitle(entry.alias), message: html });
  };

  const onAddProNote = async () => {
    const res = await addConsultationNote(id, proNoteDraft);
    if (!res.ok) return;
    setProNotes(res.notes);
    setProNoteDraft('');
  };

  const onDeleteProNote = async (noteId: string) => {
    if (await deleteConsultationNote(id, noteId)) {
      setProNotes(await listConsultationNotes(id));
    }
  };

  if (missing) {
    return (
      <View style={s.flex}>
        <ScreenHeader onBack={() => navigation.goBack()} backLabel={t.common.back} kicker={c.patientKicker} title={c.notFound} />
      </View>
    );
  }

  const weeks = entry ? mergedWeeks(entry).slice(-8) : [];
  // Ancho útil: pantalla − márgenes − relleno de la tarjeta − eje Y; cada semana son dos barras y su hueco.
  const chartW = Math.max(220, width - 40 - 32 - 36);
  const group = Math.floor((chartW - 14) / Math.max(1, weeks.length));
  const barW = Math.max(8, Math.min(18, Math.floor((group - 10) / 2)));
  const sums = weeks.map((w) => {
    let done = 0; let planned = 0;
    for (const x of Object.values(w.areas)) { if (x) { done += x[0]; planned += x[1]; } }
    return { monday: w.monday, done, planned };
  });
  const maxV = Math.max(4, ...sums.map((x) => Math.max(x.done, x.planned)));
  const chartData = sums.flatMap((x) => [
    { value: x.planned, frontColor: CHART_PLANNED, spacing: 2, label: fmtShortYmd(x.monday), labelWidth: barW * 2 + 2, labelTextStyle: s.axisLbl },
    { value: x.done, frontColor: CHART_DONE, spacing: Math.max(6, group - barW * 2 - 2) },
  ]);
  const chartA11y = `${c.chartTitle}. ${sums.map((x) => c.weekA11y(fmtShortYmd(x.monday), x.done, x.planned)).join('. ')}`;

  const informesConNota = entry ? [...entry.informes].reverse().filter((i) => i.n) : [];
  const latestInf = entry?.informes[entry.informes.length - 1];
  const seenIds = new Set(entry?.informes.flatMap((i) => i.l) ?? []);
  const nPlanned = Object.keys(counts).length;

  return (
    <View style={s.flex}>
      <ScreenHeader
        onBack={() => navigation.goBack()} backLabel={t.common.back}
        kicker={c.patientKicker} title={entry?.alias || '…'}
        subtitle={entry?.edad ? c.patientAge(entry.edad) : c.patientNoAge}
      />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {!!msg && (
          <View style={[s.banner, msg.kind === 'ok' ? s.bannerOk : s.bannerErr]} role="alert">
            <Text style={msg.kind === 'ok' ? s.bannerOkTxt : s.bannerErrTxt}>{msg.text}</Text>
          </View>
        )}

        {/* 1 · Alias y edad */}
        <Reanimated.View entering={enterAt(0)} style={s.card}>
          <View style={s.head}>
            <Initial alias={alias || '?'} size={40} />
            <Text style={s.cardTitle}>{c.identityTitle}</Text>
          </View>
          <Text style={s.fieldLbl}>{c.aliasLabel}</Text>
          <TextInput value={alias} onChangeText={setAlias} onBlur={() => void saveIdentity()} maxLength={ALIAS_MAX}
            style={s.input} accessibilityLabel={c.aliasLabel} />
          <Text style={s.fieldLbl}>{c.edadLabel}</Text>
          <TextInput value={edad} onChangeText={setEdad} onBlur={() => void saveIdentity()} maxLength={EDAD_MAX}
            placeholder={c.addEdadPh} placeholderTextColor="#6b7280" style={s.input} accessibilityLabel={c.edadLabel} />
          <Text style={s.muted}>{c.identityNote}</Text>
        </Reanimated.View>

        {/* 2 · Pauta, plantillas, revisión, nota y pase */}
        <Reanimated.View entering={enterAt(1)} style={s.card}>
          <Text style={s.cardTitle}>{c.planTitle}</Text>
          <Text style={s.muted}>{c.planSub}</Text>

          <Text style={s.fieldLbl}>{c.templatesTitle}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tplRow}>
            {BUILT_IN_PAUTA_TEMPLATES.map((tpl) => (
              <Pressable key={tpl.id} onPress={() => applyBuiltInTpl(tpl.id, tpl.counts)} accessibilityRole="button" style={s.chip}>
                <Text style={s.chipTxt}>{c.templateNames[tpl.id]}</Text>
              </Pressable>
            ))}
            {customTpls.map((tpl) => (
              <View key={tpl.id} style={s.tplChipWrap}>
                <Pressable onPress={() => applyCustomTpl(tpl)} accessibilityRole="button" style={s.tplChipBtn}>
                  <Text style={s.chipTxtOn}>{tpl.name}</Text>
                </Pressable>
                <Pressable onPress={() => void onDeleteTemplate(tpl.id)} accessibilityRole="button"
                  accessibilityLabel={c.tplDeleteA11y(tpl.name)} style={s.tplDel}>
                  <X size={15} color="#7f1d1d" strokeWidth={2.5} />
                </Pressable>
              </View>
            ))}
          </ScrollView>

          {FOLLOW_AREAS.map((a) => {
            const v = counts[a] ?? 0;
            return (
              <View key={a} style={s.areaRow}>
                <Text style={[s.areaName, v > 0 && s.areaNameOn]} numberOfLines={2}>{f.areas[a]}</Text>
                <Pressable onPress={() => step(a, -1)} disabled={v === 0} accessibilityRole="button" accessibilityLabel={c.lessA11y(f.areas[a])}
                  style={[s.stepBtn, v === 0 && s.off]}>
                  <Minus size={20} color={INK} strokeWidth={3} />
                </Pressable>
                <Text style={[s.stepNum, v > 0 && s.stepNumOn]} accessibilityLiveRegion="polite">{v}</Text>
                <Pressable onPress={() => step(a, 1)} disabled={v >= MAX_PER_WEEK} accessibilityRole="button" accessibilityLabel={c.moreA11y(f.areas[a])}
                  style={[s.stepBtn, v >= MAX_PER_WEEK && s.off]}>
                  <Plus size={20} color={INK} strokeWidth={3} />
                </Pressable>
              </View>
            );
          })}

          <View style={s.rule} />
          <Text style={s.cardTitle}>{c.reviewTitle}</Text>
          <View style={s.chips}>
            <Pressable onPress={() => { setReviewDate(''); setFreeDate(false); }} accessibilityRole="radio" accessibilityState={{ selected: noDate }}
              style={[s.chip, noDate && s.chipOn]}>
              <Text style={[s.chipTxt, noDate && s.chipTxtOn]}>{c.reviewNone}</Text>
            </Pressable>
            {quick.map((q) => (
              <Pressable key={q.key} onPress={() => { setReviewDate(q.date); setFreeDate(false); }} accessibilityRole="radio"
                accessibilityState={{ selected: quickOn === q.key }} style={[s.chip, quickOn === q.key && s.chipOn]}>
                <Text style={[s.chipTxt, quickOn === q.key && s.chipTxtOn]}>{q.label}</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => setFreeDate(true)} accessibilityRole="radio" accessibilityState={{ selected: customDate }}
              style={[s.chip, customDate && s.chipOn]}>
              <Text style={[s.chipTxt, customDate && s.chipTxtOn]}>{c.reviewFree}</Text>
            </Pressable>
          </View>
          {customDate && (
            <TextInput value={reviewDate} onChangeText={setReviewDate} placeholder={c.reviewDatePh} placeholderTextColor="#6b7280"
              maxLength={10} style={[s.input, dateInvalid && s.inputErr]} accessibilityLabel={c.reviewTitle} autoCapitalize="none" />
          )}
          {dateInvalid ? <Text style={s.errTxt}>{c.reviewInvalid}</Text>
            : !!reviewDate && <Text style={s.muted}>{c.reviewOn(fmtYmd(reviewDate))}</Text>}

          <View style={s.rule} />
          <Text style={s.cardTitle}>{c.noteTitle}</Text>
          <TextInput value={note} onChangeText={(v) => setNote(v.slice(0, PASE_NOTE_MAX))} placeholder={c.notePh} placeholderTextColor="#6b7280"
            multiline maxLength={PASE_NOTE_MAX} style={[s.input, s.inputMulti]} accessibilityLabel={c.noteTitle} />
          <Text style={s.count} accessibilityLiveRegion="polite">{c.noteCount(Array.from(note).length, PASE_NOTE_MAX)}</Text>

          {nPlanned > 0 && !saveTplOpen && (
            <Pressable onPress={() => setSaveTplOpen(true)} accessibilityRole="button" style={s.ghost}>
              <BookmarkPlus size={18} color={TEAL} strokeWidth={2.4} />
              <Text style={s.ghostTxt}>{c.saveTplBtn}</Text>
            </Pressable>
          )}
          {saveTplOpen && (
            <View style={s.tplSaveBox}>
              <TextInput value={tplName} onChangeText={setTplName} placeholder={c.saveTplPh} placeholderTextColor="#6b7280"
                maxLength={ALIAS_MAX} style={s.input} accessibilityLabel={c.saveTplPh} />
              <View style={s.btnRow}>
                <Pressable onPress={() => setSaveTplOpen(false)} accessibilityRole="button" style={[s.ghost, s.flex1]}>
                  <Text style={s.ghostTxt}>{t.common.cancel}</Text>
                </Pressable>
                <Pressable onPress={() => void onSaveTemplate()} accessibilityRole="button" style={[s.ghost, s.flex1]}>
                  <Text style={s.ghostTxt}>{c.saveIdentity}</Text>
                </Pressable>
              </View>
            </View>
          )}

          <Button onPress={() => void onGenerate()} disabled={nPlanned === 0} accessibilityLabel={c.genBtn}
            className="mt-2 h-12 rounded-2xl bg-[#00c4bd]">
            <QrCode size={20} color={INK} strokeWidth={2.6} />
            <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.display }}>{c.genBtn}</UiText>
          </Button>
          {nPlanned === 0 && <Text style={s.muted}>{c.genEmpty}</Text>}

          {paseBox && (
            <View style={s.qrBox}>
              <Text style={s.fieldLbl}>{c.genTitle}</Text>
              {paseBox.qrOk && <View style={s.qrWrap}><ValeriaQRCode value={paseBox.code} size={230} /></View>}
              <Text style={s.qrCap}>{paseBox.qrOk ? c.genReady : c.genTooLong}</Text>
              <View style={s.btnRow}>
                <Pressable onPress={() => void Share.share({ title: c.shareTitle, message: `${c.shareIntro}\n\n${paseBox.code}` })}
                  accessibilityRole="button" style={[s.ghost, s.flex1]}>
                  <Share2 size={17} color={TEAL} strokeWidth={2.4} />
                  <Text style={s.ghostTxt} numberOfLines={2}>{c.shareBtn}</Text>
                </Pressable>
                {!!paseBox.url && (
                  <Pressable onPress={() => void Share.share({ title: c.shareTitle, message: paseBox.url! })}
                    accessibilityRole="button" style={[s.ghost, s.flex1]}>
                    <Text style={s.ghostTxt} numberOfLines={2}>{c.shareLinkBtn}</Text>
                  </Pressable>
                )}
              </View>
            </View>
          )}
        </Reanimated.View>

        {/* 3 · Hecho frente a recomendado + Informe HTML */}
        <Reanimated.View entering={enterAt(2)} style={s.card}>
          <Text style={s.cardTitle}>{c.chartTitle}</Text>
          <Text style={s.muted}>{c.chartSub}</Text>
          {sums.length === 0 ? (
            <Text style={s.emptyTxt}>{c.chartEmpty}</Text>
          ) : (
            <>
              <View style={s.chart} accessible accessibilityLabel={chartA11y}>
                <BarChart
                  data={chartData} barWidth={barW} initialSpacing={6} endSpacing={4} maxValue={maxV} noOfSections={4}
                  height={150} width={chartW} yAxisLabelWidth={28} yAxisThickness={0} xAxisThickness={1} xAxisColor={V.color.border}
                  rulesColor={V.color.border} yAxisTextStyle={s.axisLbl} xAxisLabelTextStyle={s.axisLbl} barBorderRadius={4}
                  disableScroll isAnimated={false} disablePress
                />
              </View>
              <View style={s.legend}>
                <View style={s.legendItem}><View style={[s.swatch, { backgroundColor: CHART_DONE }]} /><Text style={s.legendTxt}>{c.legendDone}</Text></View>
                <View style={s.legendItem}><View style={[s.swatch, { backgroundColor: CHART_PLANNED }]} /><Text style={s.legendTxt}>{c.legendPlanned}</Text></View>
              </View>
            </>
          )}
          {(!!latestInf?.ling || !!latestInf?.top?.length) && (
            <View style={s.hlBox}>
              <Text style={s.fieldLbl}>{c.highlightsCardTitle}</Text>
              {!!latestInf?.ling && <Text style={s.muted}>{c.lingLatestLabel(latestInf.ling)}</Text>}
              {!!latestInf?.top?.length && (
                <View style={s.chips}>
                  {latestInf.top.map((item, idx) => (
                    <View key={`${idx}-${item}`} style={s.hlChip}>
                      <Text style={s.chipTxtOn}>{item}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
          {!!entry && (
            <Pressable onPress={() => void onShareHtml()} accessibilityRole="button" style={s.ghost}>
              <FileText size={18} color={TEAL} strokeWidth={2.4} />
              <Text style={s.ghostTxt}>{c.htmlBtn}</Text>
            </Pressable>
          )}
        </Reanimated.View>

        {/* 4 · Notas de la familia */}
        <Reanimated.View entering={enterAt(3)} style={s.card}>
          <Text style={s.cardTitle}>{c.familyNotesTitle}</Text>
          {informesConNota.length === 0 ? <Text style={s.emptyTxt}>{c.familyNotesNone}</Text> : informesConNota.map((i) => (
            <View key={i.i} style={s.note}>
              <Text style={s.noteDate}>{c.reportOn(fmtIso(i.t))}</Text>
              <Text style={s.noteTxt}>{i.n}</Text>
            </View>
          ))}
        </Reanimated.View>

        {/* 4b · Notas privadas de seguimiento */}
        <Reanimated.View entering={enterAt(4)} style={s.card}>
          <Text style={s.cardTitle}>{c.proNotesTitle}</Text>
          <Text style={s.muted}>{c.proNotesSub}</Text>
          <TextInput value={proNoteDraft} onChangeText={setProNoteDraft} placeholder={c.proNotesPh} placeholderTextColor="#6b7280"
            multiline maxLength={400} style={[s.input, s.inputMulti]} accessibilityLabel={c.proNotesTitle} />
          <Pressable onPress={() => void onAddProNote()} disabled={!proNoteDraft.trim()} accessibilityRole="button"
            style={[s.ghost, !proNoteDraft.trim() && s.off]}>
            <Plus size={18} color={TEAL} strokeWidth={2.4} />
            <Text style={s.ghostTxt}>{c.proNotesAdd}</Text>
          </Pressable>
          {proNotes.length === 0 ? (
            <Text style={s.emptyTxt}>{c.proNotesNone}</Text>
          ) : proNotes.map((pn) => (
            <View key={pn.id} style={s.proNoteRow}>
              <View style={s.proNoteBody}>
                <Text style={s.noteDate}>{fmtIso(pn.at)}</Text>
                <Text style={s.noteTxt}>{pn.text}</Text>
              </View>
              <Pressable onPress={() => void onDeleteProNote(pn.id)} accessibilityRole="button" accessibilityLabel={c.proNotesDelA11y}
                style={s.tplDel}>
                <Trash2 size={17} color="#b91c1c" strokeWidth={2.4} />
              </Pressable>
            </View>
          ))}
        </Reanimated.View>

        {/* 5 · Pases enviados */}
        <Reanimated.View entering={enterAt(4)} style={s.card}>
          <Text style={s.cardTitle}>{c.pasesTitle}</Text>
          {!entry || entry.pases.length === 0 ? <Text style={s.emptyTxt}>{c.pasesNone}</Text> : [...entry.pases].reverse().map((p) => (
            <Text key={p.i} style={s.paseRow}>
              {fmtIso(p.t)}
              {seenIds.has(p.i.slice(0, 12)) && <Text style={s.paseSeen}>{`  ·  ${c.paseSeen}`}</Text>}
            </Text>
          ))}
        </Reanimated.View>

        {/* 6 · Vínculo y quitar */}
        <Reanimated.View entering={enterAt(5)} style={s.card}>
          <View style={s.head}>
            <Link2 size={20} color={TEAL} strokeWidth={2.4} />
            <Text style={s.cardTitle}>{c.linkTitle}</Text>
          </View>
          <Text style={s.muted}>
            {!entry?.pidHash ? c.linkNone : !entry.familyPubKey ? c.linkPending : c.linkLinked(fmtIso(entry.vinculado))}
          </Text>
          {(!entry?.pidHash || !entry.familyPubKey) && (
            <Button variant="outline" onPress={() => void onLink()} accessibilityLabel={c.linkBtn}
              className="h-12 rounded-2xl border-[#00756f] bg-white">
              <QrCode size={19} color={TEAL} strokeWidth={2.4} />
              <UiText className="text-base text-[#005f5b]" style={{ fontFamily: FONT.bodyBlack }} numberOfLines={1}>{c.linkBtn}</UiText>
            </Button>
          )}
          {linkBox && (
            <View style={s.qrBox}>
              {linkBox.qrOk && <View style={s.qrWrap}><ValeriaQRCode value={linkBox.code} size={230} /></View>}
              <Text style={s.qrCap}>{linkBox.qrOk ? c.linkQrCaption : c.genTooLong}</Text>
              <Pressable onPress={() => void Share.share({ title: f.linkTitle, message: linkBox.code })} accessibilityRole="button" style={s.ghost}>
                <Text style={s.ghostTxt}>{c.shareBtn}</Text>
              </Pressable>
            </View>
          )}

          <View style={s.rule} />
          {!askRemove ? (
            <Pressable onPress={() => setAskRemove(true)} accessibilityRole="button" style={s.removeBtn}>
              <Trash2 size={18} color="#b91c1c" strokeWidth={2.4} />
              <Text style={s.removeTxt}>{c.removeBtn}</Text>
            </Pressable>
          ) : (
            <View style={s.confirm}>
              <Text style={s.confirmTxt}>{c.removeAsk(entry?.alias ?? '')}</Text>
              <View style={s.btnRow}>
                <Pressable onPress={() => setAskRemove(false)} accessibilityRole="button" style={[s.ghost, s.flex1]}>
                  <Text style={s.ghostTxt}>{t.common.cancel}</Text>
                </Pressable>
                <Pressable onPress={() => void onRemove()} accessibilityRole="button" style={[s.danger, s.flex1]}>
                  <Text style={s.dangerTxt}>{c.removeConfirm}</Text>
                </Pressable>
              </View>
            </View>
          )}
        </Reanimated.View>
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: V.color.pageBg },
  flex1: { flexShrink: 1, flexGrow: 1, flexBasis: 0 },
  scroll: { padding: 20, paddingBottom: 48, gap: 14 },
  card: { backgroundColor: '#ffffff', borderRadius: 22, borderWidth: 1, borderColor: '#ece5d8', padding: 16, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitle: { flexShrink: 1, fontFamily: FONT.display, fontSize: 18, lineHeight: 23, color: V.color.textPrimary },
  muted: { fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 20, color: V.color.textSecondary },
  emptyTxt: { fontFamily: FONT.bodyBold, fontSize: 15, lineHeight: 21, color: V.color.textSecondary },
  fieldLbl: { fontFamily: FONT.bodyBlack, fontSize: 14, color: V.color.textPrimary },
  input: {
    borderWidth: 1, borderColor: '#cfd8d6', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
    fontFamily: FONT.bodyBold, fontSize: 15, color: V.color.textPrimary, backgroundColor: '#fff', minHeight: 48,
  },
  inputErr: { borderColor: '#b91c1c' },
  inputMulti: { minHeight: 96, textAlignVertical: 'top' },
  errTxt: { fontFamily: FONT.bodyBlack, fontSize: 14, color: '#b91c1c' },
  count: { alignSelf: 'flex-end', fontFamily: FONT.bodyBold, fontSize: 13, color: V.color.textSecondary },
  rule: { height: 1, backgroundColor: '#ece5d8', marginVertical: 6 },
  areaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52 },
  areaName: { flexShrink: 1, flexGrow: 1, flexBasis: 0, fontFamily: FONT.bodyBold, fontSize: 15, lineHeight: 20, color: V.color.textSecondary },
  areaNameOn: { fontFamily: FONT.bodyBlack, color: V.color.textPrimary },
  stepBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#e6f9f8', borderWidth: 1.5, borderColor: '#9ed9d5', alignItems: 'center', justifyContent: 'center' },
  stepNum: { minWidth: 30, textAlign: 'center', fontFamily: FONT.display, fontSize: 22, color: '#6b7280' },
  stepNumOn: { color: TEAL },
  off: { opacity: 0.4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, borderRadius: 22, borderWidth: 1.5, borderColor: '#cfd8d6', backgroundColor: '#fff', paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  chipOn: { borderColor: TEAL, backgroundColor: '#e6f9f8' },
  chipTxt: { fontFamily: FONT.bodyBold, fontSize: 14, color: V.color.textSecondary },
  chipTxtOn: { fontFamily: FONT.bodyBlack, color: '#005f5b' },
  qrBox: { alignItems: 'stretch', gap: 10, marginTop: 8, padding: 12, borderRadius: 16, backgroundColor: '#f6f9f8', borderWidth: 1, borderColor: '#dbe4e2' },
  qrWrap: { alignItems: 'center' },
  qrCap: { fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 20, color: V.color.textSecondary, textAlign: 'center' },
  btnRow: { flexDirection: 'row', gap: 10 },
  ghost: {
    minHeight: 48, borderRadius: 16, borderWidth: 1.5, borderColor: TEAL, backgroundColor: '#fff', alignItems: 'center',
    justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingVertical: 8,
  },
  ghostTxt: { flexShrink: 1, textAlign: 'center', fontFamily: FONT.bodyBlack, fontSize: 15, color: '#005f5b' },
  chart: { marginTop: 10, marginLeft: -4, overflow: 'hidden' },
  axisLbl: { color: V.color.textSecondary, fontSize: 11 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6, marginTop: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  swatch: { width: 14, height: 14, borderRadius: 4 },
  legendTxt: { fontFamily: FONT.bodyBold, fontSize: 14, color: V.color.textPrimary },
  note: { backgroundColor: '#fff8ec', borderRadius: 14, borderWidth: 1, borderColor: '#f0e2c4', padding: 12, gap: 4 },
  noteDate: { fontFamily: FONT.bodyBlack, fontSize: 13, color: '#8a4b00' },
  noteTxt: { fontFamily: FONT.bodyBold, fontSize: 15, lineHeight: 21, color: V.color.textPrimary },
  paseRow: { fontFamily: FONT.bodyBold, fontSize: 15, lineHeight: 22, color: V.color.textPrimary },
  paseSeen: { fontFamily: FONT.bodyBlack, color: '#0a7d54' },
  removeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48 },
  removeTxt: { fontFamily: FONT.bodyBlack, fontSize: 15, color: '#b91c1c' },
  confirm: { gap: 10, padding: 12, borderRadius: 16, backgroundColor: '#fdecec', borderWidth: 1, borderColor: '#f3c1c1' },
  confirmTxt: { fontFamily: FONT.bodyBold, fontSize: 14.5, lineHeight: 20, color: '#7f1d1d' },
  danger: { minHeight: 48, borderRadius: 16, backgroundColor: '#b91c1c', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  dangerTxt: { fontFamily: FONT.bodyBlack, fontSize: 15, color: '#ffffff' },
  banner: { borderRadius: 14, padding: 12, borderWidth: 1 },
  bannerOk: { backgroundColor: '#e7f7ee', borderColor: '#b8e3cb' },
  bannerErr: { backgroundColor: '#fdecec', borderColor: '#f3c1c1' },
  bannerOkTxt: { fontFamily: FONT.bodyBlack, fontSize: 14, lineHeight: 19, color: '#065f46' },
  bannerErrTxt: { fontFamily: FONT.bodyBlack, fontSize: 14, lineHeight: 19, color: '#991b1b' },
  tplRow: { gap: 8, paddingVertical: 4 },
  tplChipWrap: { flexDirection: 'row', alignItems: 'center', borderRadius: 22, borderWidth: 1.5, borderColor: TEAL, backgroundColor: '#e6f9f8', minHeight: 44 },
  tplChipBtn: { paddingLeft: 14, paddingRight: 6, paddingVertical: 10, justifyContent: 'center' },
  tplDel: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', marginRight: 4 },
  tplSaveBox: { gap: 8, padding: 12, borderRadius: 16, backgroundColor: '#f6f9f8', borderWidth: 1, borderColor: '#dbe4e2' },
  hlBox: { gap: 6, padding: 12, borderRadius: 14, backgroundColor: '#f6f9f8', borderWidth: 1, borderColor: '#dbe4e2' },
  hlChip: { borderRadius: 16, borderWidth: 1, borderColor: '#9ed9d5', backgroundColor: '#e6f9f8', paddingHorizontal: 10, paddingVertical: 5 },
  proNoteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: '#f6f9f8', borderRadius: 14, borderWidth: 1, borderColor: '#dbe4e2', padding: 12 },
  proNoteBody: { flex: 1, minWidth: 0, gap: 4 },
});

export default CarteraPacienteScreen;
