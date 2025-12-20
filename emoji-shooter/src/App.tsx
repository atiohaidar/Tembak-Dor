import GameContainer from "./components/GameContainer";

function App() {
  return (
    <div className="w-screen h-screen bg-black flex items-center justify-center">
      <div className="relative">
        <h1 className="text-center text-purple-400 text-xl mb-2">
          Emoji Shooter 👾
        </h1>

        <GameContainer />

        {/* HUD
        <div className="absolute top-2 left-2 text-white text-sm">
          ❤️❤️❤️ <br />
          SCORE: 0
        </div> */}
      </div>
    </div>
  );
}

export default App;
