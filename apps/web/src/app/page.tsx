import { PlainFlower } from "../components";

export default function HomePage() {
  return (
    <main className="p-6">
      <PlainFlower size={64} />
      <h1 className="font-display text-title-page">Lilac</h1>
      <p>Every card opens one petal at a time.</p>
    </main>
  );
}
