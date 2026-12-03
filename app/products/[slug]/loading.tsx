
export default function Loading() {
  return (
    <main className="mx-auto max-w-7xl animate-pulse px-5 py-12">
      <div className="grid gap-10 md:grid-cols-2">
        <div className="aspect-[4/5] rounded-2xl bg-gray-200" />

        <div className="space-y-5 py-8">
          <div className="h-5 w-40 rounded bg-gray-200" />
          <div className="h-10 w-3/4 rounded bg-gray-200" />
          <div className="h-8 w-40 rounded bg-gray-200" />
          <div className="h-24 rounded bg-gray-200" />
        </div>
      </div>
    </main>
  );
}
