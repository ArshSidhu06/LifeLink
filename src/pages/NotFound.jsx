import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const NotFound = () => (
  <section className="mx-auto flex min-h-[55vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
    <p className="text-sm font-black uppercase tracking-[0.2em] text-red-600">404</p>
    <h1 className="mt-3 text-3xl font-black text-slate-900 dark:text-white">Page not found</h1>
    <p className="mt-3 text-slate-600 dark:text-slate-400">The page you are looking for does not exist or may have moved.</p>
    <Link to="/" className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-xl bg-red-600 px-5 py-3 font-bold text-white hover:bg-red-700">
      <ArrowLeft size={17} /> Back to LifeLink
    </Link>
  </section>
);

export default NotFound;
