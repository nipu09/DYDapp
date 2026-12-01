import { Link } from "react-router-dom";

const NotFoundPage = () => {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ink px-6 text-center">
      <p className="font-display text-7xl font-extrabold text-lime">404</p>

      <h1 className="mt-4 font-display text-2xl font-bold text-white">
        This page doesn't exist
      </h1>

      <p className="mt-2 max-w-sm text-sm text-white/50">
        The link may be broken, or the page may have moved.
      </p>

      <Link
        to="/dashboard"
        className="mt-8 rounded-xl bg-lime px-6 py-3 text-sm font-extrabold text-ink shadow-[3px_3px_0px_#C575F8] transition hover:-translate-y-0.5"
      >
        Back to your dashboard
      </Link>
    </main>
  );
};

export default NotFoundPage;
