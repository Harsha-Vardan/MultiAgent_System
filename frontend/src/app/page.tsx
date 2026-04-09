import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-[family-name:var(--font-geist-sans)]">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8 flex justify-between items-center">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            AI Smart Classroom
          </h1>
          <div>
            <Link
              href="/login"
              className="text-sm font-semibold text-blue-600 hover:text-blue-500 mr-4"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="text-sm font-semibold text-gray-700 hover:text-gray-900"
            >
              Sign up
            </Link>
          </div>
        </div>
      </header>

      <main className="grow flex items-center justify-center">
        <div className="text-center bg-white p-12 rounded-2xl shadow-xl max-w-lg">
          <h2 className="text-2xl font-bold tracking-tight text-black mb-4">
            Welcome to ASC
          </h2>
          <p className="text-black mb-8">
            The next-generation Agent-driven AI learning, coding, and evaluation
            platform.
          </p>
          <div className="flex justify-center gap-4">
            <Link
              href="/dashboard/student"
              className="rounded-md bg-blue-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Student Portal
            </Link>
            <Link
              href="/dashboard/teacher"
              className="rounded-md bg-white px-3.5 py-2.5 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50"
            >
              Teacher Portal
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
