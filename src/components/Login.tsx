import React from 'react';
import { motion } from 'motion/react';
import { LogIn, ShieldCheck, Map, History } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase';

export const Login: React.FC = () => {
  const handleLogin = async () => {
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error("Login failed:", error);
      alert("Error al iniciar sesión. Por favor, verifica tu configuración de Firebase.");
    }
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] flex items-center justify-center p-4 font-sans selection:bg-orange-200">
      <div className="max-w-4xl w-full grid md:grid-cols-2 bg-white rounded-[32px] overflow-hidden shadow-2xl border border-black/5">
        {/* Left Side: Visual/Editorial */}
        <div className="relative bg-stone-900 p-12 flex flex-col justify-between text-white overflow-hidden">
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,#F27D26_0%,transparent_70%)]" />
          </div>
          
          <div className="relative z-10">
            <div className="text-[10px] uppercase tracking-[0.4em] font-bold text-orange-500 mb-8">Crónicas de Quisqueya</div>
            <h1 className="text-7xl font-black leading-[0.85] tracking-tighter mb-6 italic">
              CAO<br/>NABO
            </h1>
            <p className="text-stone-400 text-sm leading-relaxed max-w-xs">
              Explora la historia de la República Dominicana a través de los ojos del gran jefe de la Maguana.
            </p>
          </div>

          <div className="relative z-10 flex gap-4 mt-12">
            <div className="flex flex-col gap-1">
              <div className="text-[10px] uppercase tracking-widest font-bold text-stone-500">Época</div>
              <div className="text-sm font-medium">Precolombina</div>
            </div>
            <div className="w-px h-8 bg-stone-800" />
            <div className="flex flex-col gap-1">
              <div className="text-[10px] uppercase tracking-widest font-bold text-stone-500">Región</div>
              <div className="text-sm font-medium">La Maguana</div>
            </div>
          </div>
        </div>

        {/* Right Side: Action */}
        <div className="p-12 flex flex-col justify-center">
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-stone-900 mb-4 tracking-tight">Bienvenido, Guerrero</h2>
            <p className="text-stone-500 text-sm">Para comenzar tu viaje por la historia de nuestra isla, necesitamos identificarte.</p>
          </div>

          <div className="space-y-6 mb-12">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center shrink-0">
                <Map className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">Mundos Infinitos</h3>
                <p className="text-xs text-stone-500">Niveles generados automáticamente que desafían tu destreza.</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                <History className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">Historia Real</h3>
                <p className="text-xs text-stone-500">Aprende sobre la cultura Taína y la resistencia de Caonabo.</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">Progreso Seguro</h3>
                <p className="text-xs text-stone-500">Tu puntuación y niveles se guardan en tu cuenta de Google.</p>
              </div>
            </div>
          </div>

          <button
            onClick={handleLogin}
            className="w-full bg-stone-900 hover:bg-black text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all active:scale-[0.98] shadow-xl shadow-stone-200"
          >
            <LogIn className="w-5 h-5" />
            Continuar con Google
          </button>

          <p className="mt-8 text-center text-[10px] text-stone-400 uppercase tracking-widest font-medium">
            Requiere configuración de Firebase para funcionar
          </p>
        </div>
      </div>
    </div>
  );
};
