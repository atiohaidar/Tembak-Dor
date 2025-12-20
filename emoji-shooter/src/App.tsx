import GameContainer from "./components/GameContainer";
import MobileControls from "./components/MobileControls";
import ShopOverlay from "./components/ShopOverlay";

function App() {
  return (
    <div className="w-screen h-screen overflow-hidden m-0 p-0"
      style={{ background: "radial-gradient(circle, #090910 0%, #000000 100%)" }}>

      {/* Overlay Title */}
      <h1 className="absolute top-4 w-full text-center text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 text-3xl font-bold tracking-wider drop-shadow-lg pointer-events-none z-10" style={{ fontFamily: '"Press Start 2P", cursive' }}>
        EMOJI SHOOTER
      </h1>

      <GameContainer />
      <MobileControls />
      <ShopOverlay />
    </div>
  );
}

export default App;

