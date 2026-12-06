export default function NotSetUp() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-2 p-6">
      <h1 className="text-xl font-semibold text-ink">Restaurant not set up yet</h1>
      <p className="text-sm text-gray-500">
        No active restaurant found in the database. Run <code className="bg-gray-100 px-1.5 py-0.5 rounded">npm run seed</code> to create the demo data.
      </p>
    </div>
  )
}
