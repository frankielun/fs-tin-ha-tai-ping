import { useState } from "react";
import { BattlefieldApp } from "./src/app/BattlefieldApp";
import { RulesScreen } from "./src/app/RulesScreen";
import { StartScreen } from "./src/app/StartScreen";
import type { MatchSettings } from "./src/app/match-settings";

type Route =
  | { kind: "start" }
  | { kind: "rules" }
  | { kind: "match"; settings: MatchSettings; key: number };

/**
 * Match flow router (ticket 09): start screen → rules or match. A rematch
 * remounts the battlefield with the same settings, which creates a fresh
 * engine instance per ADR 0001.
 */
export default function App() {
  const [route, setRoute] = useState<Route>({ kind: "start" });

  if (route.kind === "rules") {
    return <RulesScreen onBack={() => setRoute({ kind: "start" })} />;
  }

  if (route.kind === "match") {
    const { settings, key } = route;
    return (
      <BattlefieldApp
        key={key}
        mode={settings.mode}
        difficulty={settings.difficulty ?? undefined}
        onRematch={() => setRoute({ kind: "match", settings, key: Date.now() })}
        onMenu={() => setRoute({ kind: "start" })}
      />
    );
  }

  return (
    <StartScreen
      onStart={(settings) => setRoute({ kind: "match", settings, key: Date.now() })}
      onRules={() => setRoute({ kind: "rules" })}
    />
  );
}
