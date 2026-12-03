import { GameView } from "./game/GameView.tsx";
import { HealthBadge } from "./HealthBadge.tsx";

export function App() {
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Rapid Chess Arena</h1>
        <HealthBadge />
      </header>
      <GameView />
    </main>
  );
}
