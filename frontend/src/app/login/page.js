"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch } from "@/store/hooks";
import { setCredentials } from "@/store/slices/authSlice";
import { useLoginMutation, useRegisterMutation } from "@/services/api/endpoints/authApi";
import { Radio, Lock, Mail, User, AlertCircle, ArrowRight, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [isRegister, setIsRegister] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [loginTrigger, { isLoading: isLoggingIn }] = useLoginMutation();
  const [registerTrigger, { isLoading: isRegistering }] = useRegisterMutation();

  const isLoading = isLoggingIn || isRegistering;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    try {
      let res;
      if (isRegister) {
        res = await registerTrigger({ name, email, password }).unwrap();
      } else {
        res = await loginTrigger({ email, password }).unwrap();
      }

      if (res?.data?.user) {
        dispatch(setCredentials(res.data.user));
        router.push("/");
      }
    } catch (err) {
      setErrorMessage(
        err?.data?.message || err?.message || "Authentication failed. Please check your credentials."
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#171719] text-[#F7F4EF] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#202124] border border-[#3B3B3F] rounded-3xl p-8 shadow-2xl shadow-black/50">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FF5A36] to-[#E44825] flex items-center justify-center mb-3 shadow-lg shadow-[#FF5A36]/25">
            <Radio className="w-6 h-6 text-white stroke-[2.5]" />
          </div>
          <h1 className="font-heading font-extrabold text-2xl tracking-tight text-[#F7F4EF]">
            AI NEWSROOM OS
          </h1>
          <p className="text-xs text-[#AAA5A0] mt-1">
            {isRegister
              ? "Create your executive editorial account"
              : "Sign in with your newsroom credentials"}
          </p>
        </div>

        {/* Error message badge */}
        {errorMessage && (
          <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-[#AAA5A0] mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#AAA5A0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Senior Editor"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 bg-[#292A2E] border border-[#3B3B3F] rounded-xl text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36] transition-colors"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#AAA5A0] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#AAA5A0] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                placeholder="editor@newsroom.ai"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 pl-10 pr-4 bg-[#292A2E] border border-[#3B3B3F] rounded-xl text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36] transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#AAA5A0] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#AAA5A0] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={8}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 pl-10 pr-4 bg-[#292A2E] border border-[#3B3B3F] rounded-xl text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36] transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-11 mt-2 rounded-xl bg-gradient-to-r from-[#FF5A36] to-[#E44825] text-white font-bold text-xs tracking-tight shadow-lg shadow-[#FF5A36]/25 hover:brightness-105 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <span>{isLoading ? "Authenticating..." : isRegister ? "Create Account" : "Sign In to Newsroom"}</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </form>

        {/* Toggle Register / Login */}
        <div className="mt-6 pt-5 border-t border-[#3B3B3F] text-center text-xs text-[#AAA5A0]">
          {isRegister ? (
            <span>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(false);
                  setErrorMessage("");
                }}
                className="text-[#FF5A36] font-semibold hover:underline"
              >
                Sign In
              </button>
            </span>
          ) : (
            <span>
              First time setting up?{" "}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(true);
                  setErrorMessage("");
                }}
                className="text-[#FF5A36] font-semibold hover:underline"
              >
                Create Super Admin Account
              </button>
            </span>
          )}
        </div>

        {/* Security Note */}
        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[#AAA5A0]/80">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Secured via HTTP-Only JWT Cookie</span>
        </div>
      </div>
    </div>
  );
}

