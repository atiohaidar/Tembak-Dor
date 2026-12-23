import { useCallback, useEffect, useState } from "react";
import GameContainer from "./components/GameContainer";
import GameDialog from "./components/GameDialog";
import Hud from "./components/Hud";
import MobileControls from "./components/MobileControls";
import { inputEventBus, INPUT_EVENTS } from "./game/inputEventBus";
import type { GameScreen } from "./game/inputEventBus";

function App() {
  const [screen, setScreen] = useState<GameScreen | null>(null);
  const [touchControls, setTouchControls] = useState(false);
  const [cursorAim, setCursorAim] = useState(true);

  useEffect(() => {
    inputEventBus.on(INPUT_EVENTS.SCREEN, setScreen);
    return () => inputEventBus.off(INPUT_EVENTS.SCREEN, setScreen);
  }, []);

  const toggleTouchControls = useCallback(() => setTouchControls(on => !on), []);

  const toggleCursorAim = useCallback(() => {
    const next = !cursorAim;
    setCursorAim(next);
    inputEventBus.emit(INPUT_EVENTS.TOGGLE_AIM_MODE, next);
  }, [cursorAim]);

  return (
    <div className="app">
      <GameContainer />
      {touchControls && <MobileControls cursorAim={cursorAim} />}
      <Hud isHidden={screen?.name === "gameover"} />
      <GameDialog
        screen={screen}
        touchControls={touchControls}
        cursorAim={cursorAim}
        onToggleTouchControls={toggleTouchControls}
        onToggleCursorAim={toggleCursorAim}
      />
    </div>
  );
}

export default App;
