import { motion } from 'motion/react';
import { RESTAURANT } from '../util.js';
import { KentePattern, Logo } from './Brand.jsx';
import ThemeButton from './ThemeButton.jsx';

// The page around the log in, register and new password forms.
export default function AuthLayout({ title, onSubmit, children }) {
  return (
    <div className="grid min-h-dvh max-lg:grid-rows-[auto_1fr] lg:grid-cols-[1.1fr_1fr]">
      <div className="relative isolate flex flex-col overflow-hidden bg-[#14284b] text-white">
        <KentePattern className="-z-10 opacity-25 mask-[linear-gradient(to_bottom_left,black_10%,transparent_65%)]" />
        <div className="flex flex-1 flex-col justify-between gap-8 p-6 lg:p-12">
          <div className="flex items-center gap-3">
            <Logo />
            <h1>{RESTAURANT.name}</h1>
          </div>
          <div className="max-w-lg">
            <p className="font-serif text-4xl font-semibold lg:text-6xl">Akwaaba</p>
            <p className="mt-3 text-lg text-[#d5deec] lg:text-xl">
              Order your favourite Ghanaian dishes and follow them from the kitchen to your table.
            </p>
          </div>
          <p className="text-[#d5deec] max-lg:hidden">Call us: {RESTAURANT.phone}</p>
        </div>
        <div className="kente" />
      </div>
      <main className="relative m-0 grid w-full max-w-none place-items-center px-4 py-10">
        <ThemeButton className="absolute top-4 right-4" />
        <motion.form
          className="auth grid w-full max-w-[400px] gap-4"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          onSubmit={onSubmit}
        >
          <h2 className="text-3xl">{title}</h2>
          {children}
        </motion.form>
      </main>
    </div>
  );
}
