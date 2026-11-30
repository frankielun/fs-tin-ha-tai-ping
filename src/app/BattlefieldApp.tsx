import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Action, Difficulty, HitQuality, MatchMode, RpsChoice } from "../engine/index";
import { BattlefieldScene } from "../scene/BattlefieldScene";
import { ActionMenu } from "./ActionMenu";
import { RPS_LABELS } from "../scene/rps";
import type { RpsResolvedEvent } from "../scene/RpsHands";
import { BlindRpsSelect } from "./BlindRpsSelect";
import { createBlindSlots } from "./blind-select";
import { HandoffPrompt, playerName } from "./HandoffPrompt";
import { MatchCoordinator } from "./MatchCoordinator";
import { MatchEndOverlay } from "./MatchEndOverlay";
import { playSfx } from "./sfx";
import { sfxCueForEngineEvent } from "./sfx-cues";
import { PassAndPlayMatchController } from "./PassAndPlayMatchController";
import { createDemoCoordinator, createReplayCommands, DEMO_COMMAND_COUNT } from "./replay";
import { matchSettingsLabel } from "./match-settings";
import { t } from "./tokens";
import { VsAiMatchController } from "./VsAiMatchController";
import { FireController } from "../fire/FireController";
import { FireEventQueue } from "../scene/FireEventQueue";

const RPS_BUTTONS: readonly RpsChoice[] = ["paper", "scissors", "rock"];

type AppMatch = MatchCoordinator | VsAiMatchController | PassAndPlayMatchController;

function createMatch(mode: MatchMode, difficulty: Difficulty | undefined, debug: boolean): AppMatch {
  if (debug) return createDemoCoordinator();
  if (mode === "passAndPlay") return new PassAndPlayMatchController({ seed: Date.now() });
  return new VsAiMatchController({ seed: Date.now(), difficulty });
}

function outcomeText(event: RpsResolvedEvent): string {
  switch (event.winner) {
    case "player1":
      return "紅方勝出呢鋪！";
    case "player2":
      return "藍方勝出呢鋪！";
    case "draw":
      return "打和，再嚟過";
  }
}

export function BattlefieldApp({ mode = "vsAi", difficulty, debug = false, onRematch, onMenu }: {
  mode?: MatchMode | undefined;
  difficulty?: Difficulty | undefined;
  debug?: boolean | undefined;
  onRematch?: (() => void) | undefined;
  onMenu?: (() => void) | undefined;
}) {
  const matchRef = useRef<AppMatch | null>(null);
  if (matchRef.current === null) matchRef.current = createMatch(mode, difficulty, debug);
  const match = matchRef.current;
  const coordinator = match instanceof VsAiMatchController
    ? match.coordinator
    : match instanceof PassAndPlayMatchController
      ? match.coordinator
      : match;
  const isPassAndPlay = !debug && mode === "passAndPlay";
  const passAndPlayMatch = match instanceof PassAndPlayMatchController ? match : null;
  const snapshot = useSyncExternalStore(coordinator.subscribeToSnapshot, coordinator.getSnapshot);
  const replayCommands = useRef(createReplayCommands()).current;
  const [replayIndex, setReplayIndex] = useState(DEMO_COMMAND_COUNT);
  const [replayError, setReplayError] = useState<string | null>(null);
  const [rpsEvent, setRpsEvent] = useState<RpsResolvedEvent | null>(null);
  const [outcomeReady, setOutcomeReady] = useState(false);
  const [rpsError, setRpsError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [fireOpen, setFireOpen] = useState(false);
  const [shotResolving, setShotResolving] = useState(false);
  const [shotQuality, setShotQuality] = useState<HitQuality | null>(null);
  const [blindOpen, setBlindOpen] = useState(false);
  const [blindSlots, setBlindSlots] = useState(() => createBlindSlots(Math.random));
  const fireQueue = useRef(new FireEventQueue()).current;

  useEffect(() => coordinator.subscribeToEvents((event) => {
    fireQueue.push(event);
    const cue = sfxCueForEngineEvent(event, coordinator.getSnapshot().mode);
    if (cue !== null) playSfx(cue);
    if (event.type === "rpsResolved") {
      setOutcomeReady(false);
      setRpsEvent(event);
      setBlindOpen(false);
    }
  }), [coordinator, fireQueue]);

  useEffect(() => {
    if (!shotResolving) return;
    const timer = setTimeout(() => setShotResolving(false), 1700);
    return () => clearTimeout(timer);
  }, [shotResolving]);

  useEffect(() => {
    if (rpsEvent === null) return;
    const revealTimer = setTimeout(() => setOutcomeReady(true), 850);
    const clearTimer = setTimeout(() => setRpsEvent(null), 2200);
    return () => {
      clearTimeout(revealTimer);
      clearTimeout(clearTimer);
    };
  }, [rpsEvent]);

  const advanceReplay = () => {
    const command = replayCommands[replayIndex];
    if (command === undefined) return;
    coordinator.dispatch(command);
    if (coordinator.getLastError() !== null) {
      setReplayError("重演失敗，請重新啟動應用程式。");
      return;
    }
    setReplayError(null);
    setReplayIndex((current) => current + 1);
  };

  const submitRps = (choice: RpsChoice) => {
    if (!(match instanceof VsAiMatchController)) return;
    match.submitPlayerRps(choice);
    setRpsError(coordinator.getLastError() === null ? null : "呢鋪未能出招，請再試一次。");
  };

  const nextThrower = passAndPlayMatch?.nextThrowPlayer() ?? null;

  const openBlindSelect = () => {
    // A fresh per-hand-off mapping: watching a tap position reveals nothing.
    setBlindSlots(createBlindSlots(Math.random));
    setBlindOpen(true);
  };

  const submitBlindRps = (choice: RpsChoice) => {
    if (passAndPlayMatch === null || nextThrower === null) return;
    passAndPlayMatch.submitRps(nextThrower, choice);
    setBlindOpen(false);
    setRpsError(coordinator.getLastError() === null ? null : "呢鋪未能出招，請再試一次。");
  };

  const chooseAction = (action: Action) => {
    coordinator.dispatch({ type: "chooseAction", action });
    setActionError(coordinator.getLastError() === null ? null : "行動未能完成，請再試一次。");
  };

  const resolveFire = (weaponId: string, targetId: string, quality: HitQuality) => {
    coordinator.dispatch({ type: "resolveFire", weaponId, targetId, quality });
    if (coordinator.getLastError() === null) {
      setActionError(null);
      setShotQuality(quality);
      setShotResolving(true);
    } else {
      setActionError("開火未能完成，請再試一次。");
    }
    setFireOpen(false);
  };

  const canChooseRps = !debug && !shotResolving && rpsEvent === null && snapshot.status === "rps";
  const actionPhaseForHuman =
    !shotResolving && rpsEvent === null &&
    (snapshot.status === "action" || snapshot.status === "fire") &&
    snapshot.turnPlayer !== null;
  const showActionMenu =
    !debug && actionPhaseForHuman &&
    (isPassAndPlay || snapshot.turnPlayer === "player1");
  const turnName = snapshot.turnPlayer === null ? null : playerName(snapshot.turnPlayer);
  const actionHeading = isPassAndPlay && turnName !== null ? `${turnName}勝出！請揀行動` : undefined;
  const overText = snapshot.winner === null
    ? "對局完結"
    : `${playerName(snapshot.winner)}勝出，對局完結！`;
  const settingsLabel = matchSettingsLabel({ mode, difficulty: difficulty ?? null });
  const subtitle = snapshot.status === "over"
    ? "對局完結"
    : isPassAndPlay && turnName !== null
      ? `第 ${snapshot.round} 回合 · 兩人同機 · 輪到${turnName}`
      : `第 ${snapshot.round} 回合 · ${settingsLabel} · 紅方在下，藍方在上`;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.title}>天下太平</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      <View style={styles.battlefield}>
        <BattlefieldScene snapshot={snapshot} rpsEvent={rpsEvent} fireQueue={fireQueue} />
      </View>
      <View style={styles.footer}>
        {debug ? (
          <>
            <Text style={styles.caption}>所有棋子均由規則引擎快照驅動</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="播放下一個引擎快照"
              disabled={replayIndex >= replayCommands.length}
              onPress={advanceReplay}
              style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
            >
              <Text style={styles.buttonText}>
                {replayIndex >= replayCommands.length ? "重演完成" : "下一個快照：開火"}
              </Text>
            </Pressable>
            <Text style={styles.caption}>除錯重演 {Math.min(replayIndex + 1, replayCommands.length)} / {replayCommands.length}</Text>
            {replayError === null ? null : <Text style={styles.error}>{replayError}</Text>}
          </>
        ) : fireOpen ? (
          <>
            {isPassAndPlay && turnName !== null ? (
              <Text accessibilityLiveRegion="polite" style={styles.turnTag}>{turnName}開火</Text>
            ) : null}
            <FireController snapshot={snapshot} onResolve={resolveFire} onCancel={() => setFireOpen(false)} />
          </>
        ) : shotResolving ? (
          <Text accessibilityLiveRegion="polite" testID="shot-result" style={styles.outcome}>
            {shotQuality === "centerHit" ? "正中靶心！" : shotQuality === "hit" ? "命中目標！" : "射失咗！"}
          </Text>
        ) : showActionMenu ? (
          <>
            <ActionMenu
              snapshot={snapshot}
              heading={actionHeading}
              onChoose={chooseAction}
              onFire={() => setFireOpen(true)}
            />
            {actionError === null ? null : <Text style={styles.error}>{actionError}</Text>}
          </>
        ) : isPassAndPlay ? (
          <>
            {rpsEvent !== null || snapshot.status === "over" ? (
              <Text
                accessibilityLiveRegion="polite"
                style={[styles.caption, rpsEvent !== null && outcomeReady && styles.outcome]}
              >
                {rpsEvent !== null
                  ? outcomeReady ? outcomeText(rpsEvent) : "雙方出手！"
                  : overText}
              </Text>
            ) : nextThrower !== null ? (
              blindOpen ? (
                <BlindRpsSelect
                  throwPlayer={nextThrower}
                  slots={blindSlots}
                  onSubmit={submitBlindRps}
                />
              ) : (
                <HandoffPrompt throwPlayer={nextThrower} onBegin={openBlindSelect} />
              )
            ) : null}
            {rpsError === null ? null : <Text style={styles.error}>{rpsError}</Text>}
          </>
        ) : (
          <>
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.caption, rpsEvent !== null && outcomeReady && styles.outcome]}
            >
              {rpsEvent !== null
                ? outcomeReady ? outcomeText(rpsEvent) : "雙方出手！"
                : snapshot.status === "over"
                  ? overText
                  : "揀一招，贏咗就可以行動"}
            </Text>
            <View style={styles.rpsButtons}>
              {RPS_BUTTONS.map((choice) => (
                <Pressable
                  key={choice}
                  testID={`rps-${choice}`}
                  accessibilityRole="button"
                  accessibilityLabel={`出${RPS_LABELS[choice]}`}
                  accessibilityState={{ disabled: !canChooseRps }}
                  disabled={!canChooseRps}
                  onPress={() => submitRps(choice)}
                  style={({ pressed }) => [
                    styles.rpsButton,
                    !canChooseRps && styles.rpsButtonDisabled,
                    pressed && styles.buttonPressed,
                  ]}
                >
                  <Text style={styles.rpsButtonText}>{RPS_LABELS[choice]}</Text>
                </Pressable>
              ))}
            </View>
            {rpsError === null ? null : <Text style={styles.error}>{rpsError}</Text>}
          </>
        )}
      </View>
      {!debug && snapshot.status === "over" ? (
        <MatchEndOverlay snapshot={snapshot} onRematch={onRematch} onMenu={onMenu} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: t.color.sky },
  header: {
    position: "absolute",
    zIndex: 2,
    top: 48,
    left: t.space.s4,
    right: t.space.s4,
    alignItems: "center",
    padding: t.space.s3,
    borderRadius: t.radius.panel,
    backgroundColor: t.color.panel,
  },
  title: { color: t.color.text, fontSize: t.font.title, fontWeight: "800", letterSpacing: 5 },
  subtitle: { color: t.color.muted, fontSize: t.font.caption, marginTop: t.space.s2 },
  battlefield: { flex: 1 },
  footer: {
    position: "absolute",
    bottom: 24,
    left: t.space.s6,
    right: t.space.s6,
    alignItems: "center",
    padding: t.space.s3,
    borderRadius: t.radius.panel,
    backgroundColor: t.color.panel,
  },
  caption: { color: t.color.muted, fontSize: t.font.body, marginBottom: t.space.s3, textAlign: "center" },
  outcome: { color: t.color.accent, fontSize: t.font.outcome, fontWeight: "800" },
  turnTag: { color: t.color.muted, fontSize: t.font.body, marginBottom: t.space.s2, textAlign: "center" },
  button: {
    minWidth: 220,
    alignItems: "center",
    paddingHorizontal: t.space.s4,
    paddingVertical: t.space.s3,
    borderRadius: t.radius.button,
    backgroundColor: t.color.accent,
  },
  buttonPressed: { opacity: t.opacity.pressed },
  buttonText: { color: t.color.sky, fontSize: t.font.button, fontWeight: "700" },
  rpsButtons: { flexDirection: "row", gap: t.space.s3, alignSelf: "stretch" },
  rpsButton: {
    flex: 1,
    minHeight: t.size.rpsButton,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.button,
    backgroundColor: t.color.accent,
  },
  rpsButtonDisabled: { opacity: t.opacity.disabled },
  rpsButtonText: { color: t.color.sky, fontSize: t.font.rps, fontWeight: "800" },
  error: { color: t.color.flag1, fontSize: t.font.caption, marginTop: t.space.s2 },
});
