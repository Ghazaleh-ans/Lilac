import { Flower } from "../components/flowers";

export default function HomePage() {
  return (
    <main style={{ padding: 24 }}>
      <Flower petals={4} color="var(--purple)" width={64} height={64} />
      <h1>Lilac</h1>
      <p>Every card opens one petal at a time.</p>
    </main>
  );
}
