import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 p-8">
      <h1 className="text-4xl font-bold">ニコニコ風コメントオーバーレイ</h1>
      <div className="flex gap-4">
        <Link
          href="/comment"
          className="rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700"
        >
          コメント送信
        </Link>
        <Link
          href="/monitor"
          className="rounded-lg bg-green-600 px-6 py-3 text-white hover:bg-green-700"
        >
          モニター表示
        </Link>
      </div>
    </main>
  );
}
