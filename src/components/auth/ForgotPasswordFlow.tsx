import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { AlertCircle, ArrowLeft, Check, Loader2, Eye, EyeOff, X } from "lucide-react";

type Step = "email" | "otp" | "done";

interface ForgotPasswordFlowProps {
  onBack: () => void;
}

export default function ForgotPasswordFlow({ onBack }: ForgotPasswordFlowProps) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  // Cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  const passwordChecks = {
    length: newPassword.length >= 8,
    lowercase: /[a-z]/.test(newPassword),
    uppercase: /[A-Z]/.test(newPassword),
    number: /[0-9]/.test(newPassword),
  };
  const allChecksPass = Object.values(passwordChecks).every(Boolean);

  const handleSendOtp = useCallback(async () => {
    setError(null);
    setSuccess(null);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    setLoading(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth`,
    });
    setLoading(false);
    if (err) {
      setError(err.message);
    } else {
      setSuccess("OTP sent to your email. Check your inbox (and spam folder).");
      setCooldown(60);
      setStep("otp");
    }
  }, [email]);

  const handleResetPassword = useCallback(async () => {
    setError(null);
    setSuccess(null);

    if (otp.length !== 6) {
      setError("Please enter the 6-digit OTP.");
      return;
    }
    if (!allChecksPass) {
      setError("Password does not meet all requirements.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    // Verify OTP
    const { error: verifyErr } = await supabase.auth.verifyOtp({
      email,
      token: otp,
      type: "recovery",
    });

    if (verifyErr) {
      setLoading(false);
      if (verifyErr.message.toLowerCase().includes("expired")) {
        setError("OTP has expired. Please request a new one.");
      } else {
        setError(verifyErr.message || "Invalid OTP. Please try again.");
      }
      return;
    }

    // Update password
    const { error: updateErr } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setLoading(false);

    if (updateErr) {
      setError(updateErr.message);
    } else {
      setStep("done");
    }
  }, [otp, email, newPassword, confirmPassword, allChecksPass]);

  if (step === "done") {
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10">
          <Check className="h-6 w-6 text-green-500" />
        </div>
        <h3 className="text-lg font-semibold text-foreground">Password Reset Successful</h3>
        <p className="text-sm text-muted-foreground">Your password has been updated. You can now sign in.</p>
        <Button className="w-full" onClick={onBack}>
          Back to Login
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Login
      </button>

      <div>
        <h3 className="text-lg font-semibold text-foreground">Forgot Password</h3>
        <p className="text-sm text-muted-foreground">
          {step === "email"
            ? "Enter your email and we'll send you a one-time code."
            : "Enter the 6-digit code and your new password."}
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-500/50 bg-green-500/10 text-green-500">
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      {step === "email" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendOtp();
          }}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="reset-email">Email</Label>
            <Input
              id="reset-email"
              type="email"
              placeholder="analyst@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending…
              </>
            ) : (
              "Send OTP"
            )}
          </Button>
        </form>
      )}

      {step === "otp" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleResetPassword();
          }}
          className="space-y-4"
        >
          {/* OTP Input */}
          <div className="space-y-2">
            <Label>One-Time Code</Label>
            <div className="flex justify-center">
              <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                <InputOTPGroup>
                  <InputOTPSlot index={0} />
                  <InputOTPSlot index={1} />
                  <InputOTPSlot index={2} />
                  <InputOTPSlot index={3} />
                  <InputOTPSlot index={4} />
                  <InputOTPSlot index={5} />
                </InputOTPGroup>
              </InputOTP>
            </div>
          </div>

          {/* Resend */}
          <div className="text-center">
            {cooldown > 0 ? (
              <span className="text-xs text-muted-foreground">
                Resend OTP in {cooldown}s
              </span>
            ) : (
              <button
                type="button"
                className="text-xs text-primary hover:underline"
                onClick={handleSendOtp}
                disabled={loading}
              >
                Resend OTP
              </button>
            )}
          </div>

          {/* New Password */}
          <div className="space-y-2">
            <Label htmlFor="new-password">New Password</Label>
            <div className="relative">
              <Input
                id="new-password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                disabled={loading}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {/* Strength indicator */}
            <div className="space-y-1 mt-1">
              <p className="text-xs text-muted-foreground">Password requirements:</p>
              <div className="grid grid-cols-2 gap-1 text-xs">
                {Object.entries(passwordChecks).map(([key, passed]) => (
                  <div key={key} className="flex items-center gap-1">
                    {passed ? (
                      <Check className="h-3 w-3 text-green-500" />
                    ) : (
                      <X className="h-3 w-3 text-muted-foreground" />
                    )}
                    <span className={passed ? "text-green-500" : "text-muted-foreground"}>
                      {key === "length" && "8+ characters"}
                      {key === "lowercase" && "Lowercase"}
                      {key === "uppercase" && "Uppercase"}
                      {key === "number" && "Number"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirm Password</Label>
            <Input
              id="confirm-password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <Button type="submit" className="w-full" disabled={loading || !allChecksPass}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Resetting…
              </>
            ) : (
              "Reset Password"
            )}
          </Button>
        </form>
      )}
    </div>
  );
}
