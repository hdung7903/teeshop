"use client"

import { useEffect, useState, useRef } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { useAppDispatch, useAppSelector } from "@/redux/hooks"
import { verifyEmailAction, requestEmailVerificationAction, clearError } from "@/redux/authSlice"

export default function VerifyEmailPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const dispatch = useAppDispatch()
  const { isLoading, error } = useAppSelector((s) => s.auth)
  const presetEmail = searchParams.get("email") ?? ""

  const email = presetEmail
  const [code, setCode] = useState("")
  const [success, setSuccess] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [cooldownTime, setCooldownTime] = useState(0)
  const hasInitializedRef = useRef(false) // Prevent double sending in strict mode

  useEffect(() => {
    dispatch(clearError())
    if (!presetEmail || hasInitializedRef.current) return
    hasInitializedRef.current = true
    sendCode()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const sendCode = async () => {
    const result = await dispatch(requestEmailVerificationAction({ email }))
    if (requestEmailVerificationAction.fulfilled.match(result)) {
      setEmailSent(true)
      setCooldownTime(60)
    }
  }

  // Cooldown timer
  useEffect(() => {
    if (cooldownTime > 0) {
      const timer = setTimeout(() => {
        setCooldownTime(cooldownTime - 1)
      }, 1000)
      return () => clearTimeout(timer)
    }
  }, [cooldownTime])

  const onVerify = async () => {
    if (!email || code.length !== 6) return
    const result = await dispatch(verifyEmailAction({ email, verificationCode: code }))
    if (verifyEmailAction.fulfilled.match(result)) {
      setSuccess(true)
      setTimeout(() => router.push("/auth/login"), 1500)
    }
  }

  const onResend = () => {
    if (email && cooldownTime === 0) sendCode()
  }

  return (
    <div className="min-h-[calc(100dvh-8rem)] flex items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl"><h1>Xác thực email của bạn</h1></CardTitle>
          <CardDescription>Nhập mã 6 chữ số được gửi đến email của bạn</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert>
              <AlertDescription>Email đã được xác thực! Đang chuyển hướng đến trang đăng nhập…</AlertDescription>
            </Alert>
          )}

          {emailSent && !success && (
            <Alert>
              <AlertDescription>
                Mã xác thực đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư.
                {cooldownTime > 0 && ` Bạn có thể gửi lại mã sau ${cooldownTime} giây.`}
              </AlertDescription>
            </Alert>
          )}

          {!emailSent && !success && (
            <Alert>
              <AlertDescription>
                Nhấn "Gửi mã xác thực" để nhận mã xác thực qua email.
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">
                {emailSent ? "Chúng tôi đã gửi mã đến" : "Mã sẽ được gửi đến"}
              </p>
              <p className="text-sm font-medium break-all">{email || '—'}</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Mã xác thực</label>
              <div className="flex justify-center">
                <InputOTP maxLength={6} value={code} onChange={setCode}>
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
          </div>

          <div className="space-y-3">
            <Button className="w-full" onClick={onVerify} disabled={isLoading || !email || code.length !== 6}>
              Xác thực email
            </Button>
            <Button 
              variant="ghost" 
              className="w-full" 
              onClick={onResend} 
              disabled={isLoading || !email || cooldownTime > 0}
            >
              {cooldownTime > 0 ? `Gửi lại sau ${cooldownTime}s` : emailSent ? 'Gửi lại mã' : 'Gửi mã xác thực'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

