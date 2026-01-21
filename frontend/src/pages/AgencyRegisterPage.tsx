import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import authService from '@/services/authService';
import { getFriendlyErrorMessage, validatePasswordStrength } from '@/utils/errorMessages';

const agencySchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
      'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
    ),
  confirmPassword: z.string(),
  agencyCode: z.string().min(1, 'Agency code is required'),
  companyName: z.string().min(1, 'Company name is required'),
  dmwCertificate: z.any().optional(),
  secCertificate: z.any().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

type AgencyFormValues = z.infer<typeof agencySchema>;

const AgencyRegisterPage = () => {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passwordValidation, setPasswordValidation] = useState<{
    isValid: boolean;
    checks: {
      length: boolean;
      uppercase: boolean;
      lowercase: boolean;
      number: boolean;
      special: boolean;
    };
  } | null>(null);

  const form = useForm<AgencyFormValues>({
    resolver: zodResolver(agencySchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      agencyCode: '',
      companyName: '',
      dmwCertificate: undefined,
      secCertificate: undefined,
    },
  });

  const onSubmit = async (data: AgencyFormValues) => {
    setError(null);
    setLoading(true);
    try {
      const { confirmPassword, ...registrationData } = data;
      await authService.registerAgency(registrationData);
      setSuccess(true);
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Registration failed. Please try again.';
      setError(getFriendlyErrorMessage(errorMessage));
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-ocean-yellow-light via-ocean-yellow to-ocean-yellow-dark flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-xl shadow-2xl p-8 text-center">
            <div className="text-6xl mb-4">✅</div>
            <h2 className="text-2xl font-bold text-ocean-yellow-dark mb-4">Registration Successful!</h2>
            <p className="text-gray-700 mb-6">
              We've sent a verification email to your inbox. Please check your email and click the verification link to activate your account.
            </p>
            <div className="space-y-2">
              <Button
                onClick={() => navigate('/login')}
                className="w-full bg-ocean-yellow text-white hover:bg-ocean-yellow-dark"
              >
                Go to Login
              </Button>
              <Link to="/" className="block text-sm text-gray-600 hover:text-ocean-yellow-dark">
                ← Back to home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-ocean-yellow-light via-ocean-yellow to-ocean-yellow-dark flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-xl shadow-2xl p-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-ocean-yellow-dark mb-2">🏢 Agency Registration</h1>
            <p className="text-gray-600">Register your manning agency</p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email *</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="agency@example.com"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password *</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="Create a strong password"
                        className={passwordValidation && !passwordValidation.isValid && field.value ? 'border-red-500 focus-visible:ring-red-500' : ''}
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          if (e.target.value) {
                            setPasswordValidation(validatePasswordStrength(e.target.value));
                          } else {
                            setPasswordValidation(null);
                          }
                        }}
                      />
                    </FormControl>
                    {passwordValidation && field.value && (
                      <div className="mt-2 space-y-1 text-sm">
                        <div className={`flex items-center gap-2 ${passwordValidation.checks.length ? 'text-green-600' : 'text-red-600'}`}>
                          <span>{passwordValidation.checks.length ? '✓' : '✗'}</span>
                          <span>At least 8 characters</span>
                        </div>
                        <div className={`flex items-center gap-2 ${passwordValidation.checks.uppercase ? 'text-green-600' : 'text-red-600'}`}>
                          <span>{passwordValidation.checks.uppercase ? '✓' : '✗'}</span>
                          <span>One uppercase letter</span>
                        </div>
                        <div className={`flex items-center gap-2 ${passwordValidation.checks.lowercase ? 'text-green-600' : 'text-red-600'}`}>
                          <span>{passwordValidation.checks.lowercase ? '✓' : '✗'}</span>
                          <span>One lowercase letter</span>
                        </div>
                        <div className={`flex items-center gap-2 ${passwordValidation.checks.number ? 'text-green-600' : 'text-red-600'}`}>
                          <span>{passwordValidation.checks.number ? '✓' : '✗'}</span>
                          <span>One number</span>
                        </div>
                        <div className={`flex items-center gap-2 ${passwordValidation.checks.special ? 'text-green-600' : 'text-red-600'}`}>
                          <span>{passwordValidation.checks.special ? '✓' : '✗'}</span>
                          <span>One special character (@$!%*?&)</span>
                        </div>
                      </div>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm Password *</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="Confirm your password"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="agencyCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Agency Code *</FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder="Your agency code"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="companyName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Name *</FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder="Your company name"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="dmwCertificate"
                render={({ field: { value, onChange, ...fieldProps } }) => (
                  <FormItem>
                    <FormLabel>DMW Certificate (Optional)</FormLabel>
                    <FormControl>
                      <Input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          onChange(file);
                        }}
                        {...fieldProps}
                      />
                    </FormControl>
                    <FormDescription>
                      Upload your DMW certificate (PDF, JPG, or PNG)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="secCertificate"
                render={({ field: { value, onChange, ...fieldProps } }) => (
                  <FormItem>
                    <FormLabel>SEC Certificate (Optional)</FormLabel>
                    <FormControl>
                      <Input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          onChange(file);
                        }}
                        {...fieldProps}
                      />
                    </FormControl>
                    <FormDescription>
                      Upload your SEC certificate (PDF, JPG, or PNG)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className="w-full bg-ocean-yellow text-white hover:bg-ocean-yellow-dark"
                disabled={loading}
              >
                {loading ? 'Registering...' : 'Register'}
              </Button>
            </form>
          </Form>

          <div className="mt-6 text-center">
            <p className="text-gray-600">
              Already have an account?{' '}
              <Link to="/login" className="text-ocean-yellow-dark hover:underline font-semibold">
                Sign in here
              </Link>
            </p>
          </div>

          <div className="mt-4 text-center">
            <Link
              to="/register"
              className="text-sm text-gray-600 hover:text-ocean-yellow-dark"
            >
              ← Back to registration options
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgencyRegisterPage;

