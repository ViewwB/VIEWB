"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useNavigate, Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { PieChart, Eye, EyeOff, ArrowLeft, Loader2, CheckCircle, AlertCircle } from "lucide-react"
import { authService, type OwnerSigninData } from "@/lib/auth-service"

const OwnerSignin: React.FC = () => {
  const navigate = useNavigate()

  const [formData, setFormData] = useState<OwnerSigninData>({
    businessCode: "",
    ownerPassword: "",
  })

  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})
  const [fieldValidation, setFieldValidation] = useState<Record<string, boolean>>({})
  const [isFormValid, setIsFormValid] = useState(false)

  // Check if already authenticated
  useEffect(() => {
    if (authService.isAuthenticated()) {
      const user = authService.getCurrentUser()
      if (user && user.isOwner) {
        navigate("/dashboard", { replace: true })
      }
    }
  }, [navigate])

  // Real-time form validation
  useEffect(() => {
    validateForm()
  }, [formData])

  const validateField = (field: keyof OwnerSigninData, value: string): string => {
    switch (field) {
      case "businessCode":
        if (!value.trim()) return "Business code is required"
        if (!/^[A-Z0-9]{8}$/.test(value.trim().toUpperCase())) {
          return "Enter 8-character code (A-Z, 0-9)"
        }
        return ""

      case "ownerPassword":
        if (!value) return "Owner password is required"
        if (value.length < 8) return "Password must be at least 8 characters"
        if (value.length > 50) return "Password cannot exceed 50 characters"
        return ""

      default:
        return ""
    }
  }

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {}
    const validation: Record<string, boolean> = {}

    for (const field of Object.keys(formData) as (keyof OwnerSigninData)[]) {
      const error = validateField(field, formData[field])
      if (error) {
        errors[field] = error
        validation[field] = false
      } else {
        validation[field] = true
      }
    }

    setValidationErrors(errors)
    setFieldValidation(validation)

    const isValid = Object.keys(validation).length > 0 && Object.values(validation).every(Boolean)
    setIsFormValid(isValid)
    return isValid
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))

    // Clear error when user starts typing
    if (validationErrors[name]) {
      setValidationErrors((prev) => ({
        ...prev,
        [name]: "",
      }))
    }
  }

  const handleSignin = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!isFormValid) {
      setError("Please fix the validation errors above")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      const result = await authService.ownerSignin({
        businessCode: formData.businessCode.trim().toUpperCase(),
        ownerPassword: formData.ownerPassword,
      })

      if (result.success) {
        navigate("/dashboard", { replace: true })
      } else {
        setError(result.message)
      }
    } catch (err) {
      setError("An unexpected error occurred. Please try again.")
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="mb-8 text-center">
          <Link
            to="/"
            className="inline-flex items-center text-sm text-blue-600 hover:text-blue-700 mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>

          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
              <PieChart className="w-6 h-6 text-white" />
            </div>
          </div>

          <h1 className="text-3xl font-bold text-gray-900 mb-2">Business Owner Sign In</h1>
          <p className="text-gray-600">Access your business dashboard with your owner credentials</p>
        </div>

        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-4">
            <CardTitle>Sign In</CardTitle>
            <CardDescription>Enter your business code and owner password</CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {error && (
              <Alert className="border-red-200 bg-red-50">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800">{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSignin} className="space-y-5">
              {/* Business Code */}
              <div className="space-y-2">
                <Label htmlFor="businessCode" className="text-sm font-medium text-gray-700">
                  Business Code
                </Label>
                <Input
                  id="businessCode"
                  name="businessCode"
                  type="text"
                  placeholder="e.g., ABC12345"
                  value={formData.businessCode.toUpperCase()}
                  onChange={handleInputChange}
                  disabled={isLoading}
                  className={`h-11 ${
                    validationErrors.businessCode
                      ? "border-red-500 focus:ring-red-500"
                      : fieldValidation.businessCode
                        ? "border-green-500 focus:ring-green-500"
                        : ""
                  }`}
                />
                <div className="flex items-center justify-between">
                  {validationErrors.businessCode && (
                    <span className="text-xs text-red-600 font-medium">{validationErrors.businessCode}</span>
                  )}
                  {fieldValidation.businessCode && (
                    <span className="text-xs text-green-600 font-medium flex items-center gap-1 ml-auto">
                      <CheckCircle className="w-3 h-3" />
                      Valid
                    </span>
                  )}
                </div>
              </div>

              {/* Owner Password */}
              <div className="space-y-2">
                <Label htmlFor="ownerPassword" className="text-sm font-medium text-gray-700">
                  Owner Password
                </Label>
                <div className="relative">
                  <Input
                    id="ownerPassword"
                    name="ownerPassword"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your owner password"
                    value={formData.ownerPassword}
                    onChange={handleInputChange}
                    disabled={isLoading}
                    className={`h-11 pr-10 ${
                      validationErrors.ownerPassword
                        ? "border-red-500 focus:ring-red-500"
                        : fieldValidation.ownerPassword
                          ? "border-green-500 focus:ring-green-500"
                          : ""
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  {validationErrors.ownerPassword && (
                    <span className="text-xs text-red-600 font-medium">{validationErrors.ownerPassword}</span>
                  )}
                  {fieldValidation.ownerPassword && (
                    <span className="text-xs text-green-600 font-medium flex items-center gap-1 ml-auto">
                      <CheckCircle className="w-3 h-3" />
                      Valid
                    </span>
                  )}
                </div>
              </div>

              {/* Sign In Button */}
              <Button
                type="submit"
                disabled={!isFormValid || isLoading}
                className="w-full h-11 text-base font-medium mt-6"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign In as Owner"
                )}
              </Button>
            </form>

            {/* Footer Links */}
            <div className="space-y-3 pt-4 border-t border-gray-200">
              <p className="text-center text-sm text-gray-600">
                Don't have a business account yet?{" "}
                <Link to="/signup" className="text-blue-600 hover:text-blue-700 font-medium transition-colors">
                  Create Business
                </Link>
              </p>
              <p className="text-center text-sm text-gray-600">
                Staff member?{" "}
                <Link to="/signin" className="text-blue-600 hover:text-blue-700 font-medium transition-colors">
                  Staff Sign In
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Security Notice */}
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-xs text-blue-800 text-center">
            🔒 This is a secure owner-only sign-in. Never share your business code or owner password with staff members.
          </p>
        </div>
      </div>
    </div>
  )
}

export default OwnerSignin
