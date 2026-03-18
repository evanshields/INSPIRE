"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { Lock, Eye, EyeOff, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetSuccess, setResetSuccess] = useState(false);
  const searchParams = useSearchParams();

  useEffect(() => {
    const token = searchParams.get("reset");
    if (token) {
      setResetMode(true);
      setResetToken(token);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (data.success) {
        router.push("/dashboard");
      } else {
        setError(data.message || "Invalid credentials");
      }
    } catch {
      setError("Failed to authenticate");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <div className="bg-black py-6 flex flex-col items-center">
        <Image
          src="/assets/usdv-logo-white.png"
          alt="USDV Capital"
          width={160}
          height={48}
          className="h-10 md:h-12 w-auto"
        />
        <p className="text-white/80 text-[10px] tracking-[3px] uppercase mt-3">
          Institutional Quality. Individual Access.
        </p>
        <div className="h-1 bg-[#0171E2] mt-6 w-full max-w-md" />
      </div>
      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader className="text-center pb-4">
            <div className="mx-auto w-14 h-14 bg-[#0171E2]/10 rounded-full flex items-center justify-center mb-4">
              {resetMode ? <KeyRound className="w-7 h-7 text-[#0171E2]" /> : <Lock className="w-7 h-7 text-[#0171E2]" />}
            </div>
            <CardTitle className="text-2xl font-heading">
              {resetMode ? "Reset Password" : "Inspire"}
            </CardTitle>
            <p className="text-muted-foreground mt-2 text-sm">
              {resetMode ? "Enter your new password" : "Sign in to USDV Capital Operations"}
            </p>
          </CardHeader>
          <CardContent>
            {resetMode ? (
              <div className="space-y-4">
                {resetSuccess ? (
                  <>
                    <p className="text-sm text-green-600 text-center">Password reset successfully!</p>
                    <Button
                      onClick={() => { setResetMode(false); setResetSuccess(false); router.replace("/login"); }}
                      className="w-full h-11 bg-[#0171E2] hover:bg-[#0161c2] text-white font-semibold"
                    >
                      Sign In
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="new-password">New Password</Label>
                      <div className="relative">
                        <Input
                          id="new-password"
                          type={showPassword ? "text" : "password"}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Min 8 characters"
                          className="h-11 pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                          tabIndex={-1}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="confirm-password">Confirm Password</Label>
                      <Input
                        id="confirm-password"
                        type={showPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm your password"
                        className="h-11"
                      />
                    </div>
                    {error && <p className="text-sm text-red-600">{error}</p>}
                    <Button
                      onClick={async () => {
                        if (newPassword !== confirmPassword) {
                          setError("Passwords do not match");
                          return;
                        }
                        if (newPassword.length < 8) {
                          setError("Password must be at least 8 characters");
                          return;
                        }
                        setIsLoading(true);
                        setError("");
                        try {
                          const res = await fetch("/api/admin/reset-password", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ token: resetToken, password: newPassword }),
                          });
                          const data = await res.json();
                          if (data.success) {
                            setResetSuccess(true);
                          } else {
                            setError(data.message || "Failed to reset password");
                          }
                        } catch {
                          setError("Failed to reset password");
                        } finally {
                          setIsLoading(false);
                        }
                      }}
                      className="w-full h-11 bg-[#0171E2] hover:bg-[#0161c2] text-white font-semibold"
                      disabled={isLoading || !newPassword || !confirmPassword}
                    >
                      {isLoading ? "Resetting..." : "Reset Password"}
                    </Button>
                  </>
                )}
              </div>
            ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@usdvcapital.com"
                  disabled={isLoading}
                  autoComplete="email"
                  className="h-11"
                />
              </div>
              {!forgotMode && (
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      disabled={isLoading}
                      autoComplete="current-password"
                      className="h-11 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}
              {error && <p className="text-sm text-red-600">{error}</p>}
              {resetSent && (
                <p className="text-sm text-green-600">
                  If that email exists, a reset link has been sent.
                </p>
              )}
              {!forgotMode ? (
                <>
                  <Button
                    type="submit"
                    className="w-full h-11 bg-[#0171E2] hover:bg-[#0161c2] text-white font-semibold"
                    disabled={isLoading || !email || !password}
                  >
                    {isLoading ? "Signing in..." : "Sign In"}
                  </Button>
                  <button
                    type="button"
                    onClick={() => { setForgotMode(true); setError(""); }}
                    className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Forgot password?
                  </button>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    className="w-full h-11 bg-[#0171E2] hover:bg-[#0161c2] text-white font-semibold"
                    disabled={isLoading || !email}
                    onClick={async () => {
                      setIsLoading(true);
                      setError("");
                      try {
                        await fetch("/api/admin/forgot-password", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ email }),
                        });
                        setResetSent(true);
                      } catch {
                        setError("Failed to send reset email");
                      } finally {
                        setIsLoading(false);
                      }
                    }}
                  >
                    {isLoading ? "Sending..." : "Send Reset Link"}
                  </Button>
                  <button
                    type="button"
                    onClick={() => { setForgotMode(false); setResetSent(false); setError(""); }}
                    className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Back to sign in
                  </button>
                </>
              )}
            </form>
            )}
          </CardContent>
        </Card>
      </div>
      <div className="bg-black py-4 text-center">
        <p className="text-gray-600 text-xs">Inspire — USDV Capital</p>
      </div>
    </div>
  );
}
