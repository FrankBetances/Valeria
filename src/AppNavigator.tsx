// ============================================================================
// Valeria+ · Navegador de ejemplo (V3.1)
// Flujo completo:
//   Welcome → Credits → (PatientSelect ó FichaRegistro) → ExerciseSelection
//           → LingTest → ExercisePlayer → Results
//
// [V3] Welcome ofrece dos caminos:
//   · "Comenzar"                    → Credits → FichaRegistro (alta nueva).
//   · "Ya tengo un paciente"       → PatientSelect (retomar ficha existente).
//
// El Test de Ling es una comprobación auditiva PREVIA a los ejercicios, solo para
// pacientes con audífonos/implante. ExerciseSelectionScreen lee la patología de
// la ficha activa: si indica audífono/implante navega a LingTest al pulsar
// "Practicar" (navigation.navigate('LingTest', { id })); si no, va directo a
// ExercisePlayer. Dentro de LingTest, el tutor confirma de nuevo si procede y:
//   · "No usa equipo"  → navega directo a ExercisePlayer.
//   · "Sí usa equipo"  → realiza el test y luego navega a ExercisePlayer.
// (LingTest reenvía los params al Player, así no se rompe la sesión.)
//
// Dependencias:
//   npm install @react-navigation/native @react-navigation/native-stack \
//     react-native-screens react-native-safe-area-context \
//     @react-native-async-storage/async-storage react-native-svg
//   (En bare RN, además: cd ios && pod install)
// ============================================================================
import { ValeriaFollowUpScreen } from './ValeriaFollowUpScreen';
import { ValeriaErrorBoundary } from './ValeriaErrorBoundary';
import { ValeriaAdultGateScreen } from './ValeriaAdultGateScreen';
import { checkAgeSignalsAtStartup, shouldShowAdultGate } from './valeriaAgeSignals';
import React, { useEffect, useRef, useState } from 'react';
import { View, Linking } from 'react-native';
import { NavigationContainer, createNavigationContainerRef, NavigatorScreenParams } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { initNotifications, refreshDailyReminders, registerPlanProgressProvider } from './valeriaNotifications';
import { setFollowPlanChangeListener, loadActivePlanProgress } from './valeriaFollowUp';
import { tNow } from './i18n/catalog';
import { subscribeUiLang } from './valeriaUiLang';
import { hydrateAccessibilityPrefs } from './valeriaCalmMode';
import { V } from './valeriaTheme';
import { noteScreen } from './valeriaTelemetry';
import { ValeriaMisclickBoundary } from './ValeriaMisclickBoundary';
import { ValeriaSUSModal } from './ValeriaSUSModal';
import { PortalHost } from '@rn-primitives/portal';
import { useValeriaFonts } from './ui/fonts';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { HeroUINativeProvider } from 'heroui-native';
import { Toaster } from 'sonner-native';
import { LuaCheerOverlay } from './ui/LuaCheer';

import ValeriaWelcomeScreen from './ValeriaWelcomeScreen';
import ValeriaCreditsScreen from './ValeriaCreditsScreen';
import { AulaPinScreen } from './ValeriaAula/AulaPinScreen';
import { AulaHubScreen } from './ValeriaAula/AulaHubScreen';
import { AulaAlumnoScreen } from './ValeriaAula/AulaAlumnoScreen';
import { AulaPlanScreen } from './ValeriaAula/AulaPlanScreen';
import { AulaSesionScreen } from './ValeriaAula/AulaSesionScreen';
import { AulaSeguimientoScreen } from './ValeriaAula/AulaSeguimientoScreen';
import { AulaInformeScreen } from './ValeriaAula/AulaInformeScreen';
import { AulaCedulasScreen } from './ValeriaAula/AulaCedulasScreen';
import { AulaMicroRetosScreen } from './ValeriaAula/AulaMicroRetosScreen';
import { CarteraScreen } from './ValeriaCartera/CarteraScreen';
import { CarteraPacienteScreen } from './ValeriaCartera/CarteraPacienteScreen';
import { ValeriaHomeRoutineScreen } from './ValeriaHomeRoutineScreen';
import { INFORME_PREFIX } from './valeriaCarteraCodec';
import type { Sesion as AulaSesionData } from './ValeriaAula/aulaTypes';
import ValeriaPatientSelectScreen from './ValeriaPatientSelectScreen';
import ValeriaFichaRegistroScreen from './ValeriaFichaRegistroScreen';
import MainTabNavigator, { ValeriaTabParamList } from './MainTabNavigator';
import ValeriaBlockListScreen from './ValeriaBlockListScreen';
import { BlockKey } from './valeriaBlocks';
import ValeriaLingTestScreen from './ValeriaLingTestScreen';
import ValeriaExercisePlayerScreen from './ValeriaExercisePlayerScreen';
import ValeriaMinimalPairsScreen from './ValeriaMinimalPairsScreen';
import ValeriaSemanticExpansionScreen from './ValeriaSemanticExpansionScreen';
import ValeriaAcademyScreen from './ValeriaAcademy';
// Bloque 7 · Realidad Aumentada. La pantalla es solo la antesala en JS: el
// ejercicio corre en el host nativo de cámara + escena 3D. Si ese host no
// existe, la tarjeta del hub ni siquiera se renderiza (valeriaArBridge).
import ValeriaArLauncherScreen from './ValeriaArLauncherScreen';
// [V3.1] La ruta Results la sirve el panel de paciente. ValeriaResultsScreen (V2.x)
// fue eliminada de la base de código.
import ValeriaPatientResultsDashboardScreen from './ValeriaPatientResultsDashboardScreen';
import { SensoryBlockListScreen, SensoryExerciseScreen } from './ValeriaSensory';
import { ValeriaWritingExerciseScreen } from './ValeriaWritingExerciseScreen';
import ValeriaLuaScreen from './ValeriaLuaScreen';
import ValeriaSteamWorldsScreen from './ValeriaSteamWorldsScreen';
import ValeriaSteamWorldScreen from './ValeriaSteamWorldScreen';
import ValeriaSteamChallengeScreen from './ValeriaSteamChallengeScreen';
import ValeriaSteamLuaSoloScreen from './ValeriaSteamLuaSoloScreen';
import ValeriaArCatalogScreen from './ValeriaArCatalogScreen';
import ValeriaArActivityScreen from './ValeriaArActivityScreen';
import type { SteamWorldId } from './steam/types';
import type { LuaSoloId } from './steam/luaSolo';
import {
  ValeriaAventurasLuaHubScreen,
  LuaAssessmentPlayerScreen,
  LuaStoryViewerScreen,
  LuaSongPlayerScreen,
  LuaGamePlayerScreen,
  LuaFreeDrawScreen,
  AgeBand,
} from './AventurasLua';
import type { PictoKey } from './ValeriaPixelArt';
import { ObjetivosScreen } from './ValeriaObjetivos/ObjetivosScreen';
import { ObjetivoDetalleScreen } from './ValeriaObjetivos/ObjetivoDetalleScreen';
import { ObjetivoApuntarScreen } from './ValeriaObjetivos/ObjetivoApuntarScreen';
import { ObjetivoCompartirScreen } from './ValeriaObjetivos/ObjetivoCompartirScreen';
import { ObjetivosCasaScreen } from './ValeriaObjetivos/ObjetivosCasaScreen';
import type { ParamsObjetivo } from './ValeriaObjetivos/objetivosUi';
import { OBJETIVO_PREFIX } from './valeriaObjetivosCodec';

export type ValeriaStackParamList = {
  Welcome: undefined;
  Credits: undefined;
  // Modo aula (P5–P6): para docentes de educación especial; no toca los flujos de las familias.
  AulaPin: { para?: 'entrar' | 'salir' | 'desbloquear' } | undefined;
  AulaHub: undefined;
  AulaAlumno: { pid?: string } | undefined;
  AulaPlan: { rutinaId?: string; ver?: 'rutinas' } | undefined;
  AulaSesion: { rutinaId?: string; sesion?: AulaSesionData } | undefined;
  AulaSeguimiento: { pid?: string; tab?: 'alumno' | 'grupo' } | undefined;
  AulaInforme: { pid?: string } | undefined;
  AulaCedulas: undefined;
  AulaMicroRetos: undefined;
  Cartera: { incomingCode?: string } | undefined;
  CarteraPaciente: { id: string };
  HomeRoutine: { tab?: 'today' | 'micro' | 'print' } | undefined;
  // Objetivos compartidos: las mismas pantallas para el aula, la casa y la cartera.
  Objetivos: ParamsObjetivo | undefined;
  ObjetivoDetalle: ParamsObjetivo;
  ObjetivoApuntar: ParamsObjetivo;
  ObjetivoCompartir: ParamsObjetivo;
  ObjetivosCasa: { incomingCode?: string } | undefined;
  LuaInfo: undefined;
  PatientSelect: undefined;
  FichaRegistro: undefined;
  // Monta el MainTabNavigator. Acepta params anidados (`{ screen: 'Academy' }`)
  // porque hay botones que prometen un destino concreto —«Volver a
  // ejercicios», «Empezar por la formación»— y no pueden quedar a merced de
  // cuál sea la pestaña inicial.
  ExerciseSelection: NavigatorScreenParams<ValeriaTabParamList> | undefined;
  // [v11] Lista prescribible de UN bloque. En la v10.2 era un `useState`
  // dentro de ExerciseSelection, no una ruta: por eso el atrás de Android
  // salía de la pantalla entera y la telemetría no sabía distinguir navegar
  // de prescribir. Clave NUEVA en telemetry.screens — adición, no ruptura.
  BlockList: { block: BlockKey };
  LingTest: { id?: string } | undefined;
  ExercisePlayer: { id?: string } | undefined;
  MinimalPairs: undefined;
  SemanticExpansion: undefined;
  ArLauncher: { luaSolo?: LuaSoloId } | undefined;
  // `dominio: 'aula'` abre directo el dominio «En el aula» (Modo aula, P8).
  Academy: { dominio?: 'aula' } | undefined;
  SensoryBlockList: undefined;
  SensoryExercise: { exerciseId?: string } | undefined;
  Writing: undefined;
  Results: undefined;
  FollowUp: { incomingCode?: string } | undefined;
  AventurasLuaHub: undefined;
  LuaAssessmentPlayer: { ageBand: AgeBand; initialQuestionIndex?: number };
  LuaStoryViewer: { storyId: string };
  LuaSongPlayer: { songId: string };
  LuaGamePlayer: { gameId: string };
  LuaFreeDraw: { title?: string; prompt?: string; pics?: PictoKey[] } | undefined;
  SteamWorlds: undefined;
  SteamWorld: { worldId: SteamWorldId; mode?: 'LUA_SOLO' | 'SET_SOLO' | 'SET_WITH_LUA' };
  ArCatalog: undefined;
  ArActivity: { id: string; mode?: 'LUA_SOLO' | 'SET_SOLO' | 'SET_WITH_LUA' };
  SteamChallenge: { worldId: SteamWorldId; challengeId: string };
  SteamLuaSolo: undefined;
};

const Stack = createNativeStackNavigator<ValeriaStackParamList>();

// Cabecera propia en cada pantalla -> ocultamos la nativa.
export const ValeriaNavigator: React.FC = () => (
  <Stack.Navigator
    initialRouteName="Welcome"
    screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: '#f6fafa' } }}
  >
    <Stack.Screen name="Welcome" component={ValeriaWelcomeScreen} />
    <Stack.Screen name="Credits" component={ValeriaCreditsScreen} />
    <Stack.Screen name="AulaPin" component={AulaPinScreen as any} />
    <Stack.Screen name="AulaHub" component={AulaHubScreen as any} options={{ gestureEnabled: false }} />
    <Stack.Screen name="AulaAlumno" component={AulaAlumnoScreen as any} />
    <Stack.Screen name="AulaPlan" component={AulaPlanScreen as any} />
    <Stack.Screen name="AulaSesion" component={AulaSesionScreen as any} />
    <Stack.Screen name="AulaSeguimiento" component={AulaSeguimientoScreen as any} />
    <Stack.Screen name="AulaInforme" component={AulaInformeScreen as any} />
    <Stack.Screen name="AulaCedulas" component={AulaCedulasScreen as any} />
    <Stack.Screen name="AulaMicroRetos" component={AulaMicroRetosScreen as any} />
    <Stack.Screen name="Cartera" component={CarteraScreen as any} />
    <Stack.Screen name="CarteraPaciente" component={CarteraPacienteScreen as any} />
    <Stack.Screen name="HomeRoutine" component={ValeriaHomeRoutineScreen} />
    <Stack.Screen name="Objetivos" component={ObjetivosScreen as any} />
    <Stack.Screen name="ObjetivoDetalle" component={ObjetivoDetalleScreen as any} />
    <Stack.Screen name="ObjetivoApuntar" component={ObjetivoApuntarScreen as any} />
    <Stack.Screen name="ObjetivoCompartir" component={ObjetivoCompartirScreen as any} />
    <Stack.Screen name="ObjetivosCasa" component={ObjetivosCasaScreen as any} />
    <Stack.Screen name="LuaInfo" component={ValeriaLuaScreen} />
    <Stack.Screen name="PatientSelect" component={ValeriaPatientSelectScreen} />
    <Stack.Screen name="FichaRegistro" component={ValeriaFichaRegistroScreen} />
    {/* La interfaz v11 va cableada DIRECTA. Hubo un interruptor
        (`ENABLE_V11_UI`) para poder construirla sin tocar la app en
        producción, y cumplió su papel — pero también permitía compilar una
        versión en la que no se veía ningún cambio, y eso costó un build
        entregado a evaluación externa sin la interfaz nueva. Retirado: si
        está en `main`, está en la app.

        El nombre de ruta se conserva: la telemetría del piloto indexa el
        tiempo por nombre de ruta y rebautizarlo partiría la serie. */}
    <Stack.Screen name="ExerciseSelection" component={MainTabNavigator} />
    {/* [v11] Solo la alcanza el hub v11. Vive en el stack RAÍZ, no dentro de
        las pestañas: prescribir es una tarea con principio y fin, y la barra
        inferior invitaría a abandonarla a medias. */}
    <Stack.Screen name="BlockList" component={ValeriaBlockListScreen} />
    <Stack.Screen name="LingTest" component={ValeriaLingTestScreen} />
    <Stack.Screen name="ExercisePlayer" component={ValeriaExercisePlayerScreen} />
    <Stack.Screen name="MinimalPairs" component={ValeriaMinimalPairsScreen} />
    <Stack.Screen name="SemanticExpansion" component={ValeriaSemanticExpansionScreen} />
    <Stack.Screen name="ArLauncher" component={ValeriaArLauncherScreen} />
    <Stack.Screen name="Academy" component={ValeriaAcademyScreen} />
    <Stack.Screen name="SensoryBlockList" component={SensoryBlockListScreen} />
    <Stack.Screen name="SensoryExercise" component={SensoryExerciseScreen} />
    {/* La pizarra no necesita parámetros de ruta: se le pasa la vuelta atrás. */}
    <Stack.Screen name="Writing">
      {({ navigation: nav }) => <ValeriaWritingExerciseScreen onBack={() => nav.goBack()} />}
    </Stack.Screen>
    <Stack.Screen name="Results" component={ValeriaPatientResultsDashboardScreen} />
    <Stack.Screen name="FollowUp" component={ValeriaFollowUpScreen} />
    <Stack.Screen name="AventurasLuaHub" component={ValeriaAventurasLuaHubScreen} />
    <Stack.Screen name="LuaAssessmentPlayer" component={LuaAssessmentPlayerScreen} />
    <Stack.Screen name="LuaStoryViewer" component={LuaStoryViewerScreen} />
    <Stack.Screen name="LuaSongPlayer" component={LuaSongPlayerScreen} />
    <Stack.Screen name="LuaGamePlayer" component={LuaGamePlayerScreen} />
    <Stack.Screen name="LuaFreeDraw" component={LuaFreeDrawScreen} />
    {/* Mundos STEAM (plan §4 R5): una tarjeta de la rejilla abre los quince. */}
    <Stack.Screen name="SteamWorlds" component={ValeriaSteamWorldsScreen as any} />
    <Stack.Screen name="SteamWorld" component={ValeriaSteamWorldScreen as any} />
    <Stack.Screen name="SteamChallenge" component={ValeriaSteamChallengeScreen as any} />
    <Stack.Screen name="SteamLuaSolo" component={ValeriaSteamLuaSoloScreen as any} />
    <Stack.Screen name="ArCatalog" component={ValeriaArCatalogScreen as any} />
    <Stack.Screen name="ArActivity" component={ValeriaArActivityScreen as any} />
  </Stack.Navigator>
);

// Con el edge-to-edge de Android 15+ (obligatorio desde Expo SDK 54) la app se
// dibuja bajo las barras del sistema. Este marco reserva la zona de la barra de
// estado en turquesa (color de las cabeceras) y la de la barra de gestos en el
// color de página, para que ningún botón quede debajo.
const SafeFrame: React.FC = () => {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: V.color.primary, paddingTop: insets.top }}>
      <View style={{ flex: 1, backgroundColor: V.color.pageBg, paddingBottom: insets.bottom }}>
        {/* La telemetría envuelve todo: cuenta como misclick cualquier toque en
            zonas muertas (ningún elemento interactivo lo reclama) sin bloquear. */}
        <ValeriaMisclickBoundary>
          <ValeriaNavigator />
        </ValeriaMisclickBoundary>
        {/* Modal SUS global: se autodispara con rate limiting (hito de 4 bloques,
            máx. 1 vez/semana) desde valeriaTelemetry, sea cual sea la pantalla. */}
        <ValeriaSUSModal />
        {/* React Native Reusables: aquí se pintan diálogos y menús (Portal). */}
        <PortalHost />
      </View>
    </View>
  );
};

// Si tu app YA tiene un NavigationContainer, importa solo <ValeriaNavigator />
// y añádelo a tu stack raíz. Si no, usa <ValeriaApp /> tal cual.
// Ref del navegador para leer la ruta activa y medir el tiempo activo por
// pantalla (telemetría de usabilidad) sin acoplar cada screen.
export const navigationRef = createNavigationContainerRef<ValeriaStackParamList>();

const SafeAdultGateFrame: React.FC<{ onUnlock: () => void }> = ({ onUnlock }) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: V.color.primary, paddingTop: insets.top }}>
      <View style={{ flex: 1, backgroundColor: V.color.pageBg, paddingBottom: insets.bottom }}>
        <ValeriaAdultGateScreen onUnlock={onUnlock} />
      </View>
    </View>
  );
};

export const ValeriaApp: React.FC = () => {
  // Fredoka y Nunito (src/ui/fonts.ts). Hasta que cargan, la pantalla de
  // arranque sigue a la vista: sin parpadeo de la fuente del sistema.
  const [fontsReady] = useValeriaFonts();
  // Handler y canal Android de los recordatorios diarios (pantalla de bloqueo),
  // más la rotación diaria del consejo para padres si los avisos están activos.
  useEffect(() => {
    registerPlanProgressProvider(() => loadActivePlanProgress(tNow().followUp.areas));
    setFollowPlanChangeListener(() => { void refreshDailyReminders(); });
    initNotifications();
    void hydrateAccessibilityPrefs();
    void refreshDailyReminders();
    return () => { setFollowPlanChangeListener(null); };
  }, []);

  // Los recordatorios se PROGRAMAN por adelantado con su texto ya dentro, así
  // que un cambio de idioma no alcanza a los que están en cola: seguirían
  // llegando a la pantalla de bloqueo en el idioma anterior durante días.
  // Reprogramarlos al cambiar cuesta una llamada y evita esa incoherencia.
  // (`refreshDailyReminders` no hace nada si el adulto los tiene apagados.)
  useEffect(() => subscribeUiLang(() => { void refreshDailyReminders(); }), []);

  const openNoteLink = (url?: string | null) => {
    if (!url || !url.includes('valeria://nota')) return;
    const m = url.match(/[?&]c=([^&#]+)/i);
    if (!m || !m[1]) return;
    let incomingCode = m[1];
    try { incomingCode = decodeURIComponent(m[1]); } catch (e) { /* use raw */ }
    if (navigationRef.isReady()) {
      // Un informe de la familia lo abre la cartera del profesional; el resto, el seguimiento.
      if (incomingCode.replace(/\s+/g, '').startsWith(INFORME_PREFIX)) navigationRef.navigate('Cartera', { incomingCode });
      else if (incomingCode.trim().startsWith(OBJETIVO_PREFIX)) navigationRef.navigate('ObjetivosCasa', { incomingCode });
      else navigationRef.navigate('FollowUp', { incomingCode });
    }
  };

  useEffect(() => {
    void Linking.getInitialURL().then(openNoteLink).catch(() => {});
    const sub = Linking.addEventListener('url', ({ url }) => openNoteLink(url));
    return () => sub.remove();
  }, []);

  const [adultGatePending, setAdultGatePending] = useState(false);
  useEffect(() => {
    let active = true;
    void checkAgeSignalsAtStartup().then((sig) => {
      if (active && shouldShowAdultGate(sig)) setAdultGatePending(true);
    });
    return () => { active = false; };
  }, []);

  const lastRoute = useRef<string | null>(null);
  // Cierra el tramo de la pantalla anterior y abre el nuevo en cada cambio de
  // ruta. Solo hace aritmética de timestamps → no bloquea el hilo principal.
  const handleRoute = () => {
    const name = navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined;
    if (name && name !== lastRoute.current) { lastRoute.current = name; noteScreen(name); }
  };
  if (!fontsReady) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <HeroUINativeProvider>
    <SafeAreaProvider>
      <ValeriaErrorBoundary
        getScreenName={() => lastRoute.current ?? undefined}
        onBackHome={() => {
          try {
            if (navigationRef.isReady()) navigationRef.resetRoot({ index: 0, routes: [{ name: 'Welcome' }] });
          } catch { /* remount via resetKey restores initialRouteName Welcome */ }
        }}
      >
        {adultGatePending ? (
          <SafeAdultGateFrame onUnlock={() => setAdultGatePending(false)} />
        ) : (
          <NavigationContainer
            ref={navigationRef}
            onReady={() => {
              handleRoute();
              void Linking.getInitialURL().then(openNoteLink).catch(() => {});
            }}
            onStateChange={handleRoute}
          >
            <SafeFrame />
          </NavigationContainer>
        )}
      </ValeriaErrorBoundary>
      <Toaster position="top-center" richColors />
      <LuaCheerOverlay />
    </SafeAreaProvider>
    </HeroUINativeProvider>
    </GestureHandlerRootView>
  );
};

export default ValeriaApp;
