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

const visaTypes = ['TOURIST', 'BUSINESS', 'WORK', 'TRANSIT', 'CREW', 'OTHER'];

const embassySchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
      'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
    ),
  confirmPassword: z.string(),
  name: z.string().min(1, 'Embassy name is required'),
  country: z.string().min(1, 'Country is required'),
  address: z.string().optional(),
  phone: z.string().optional(),
  supportedCountries: z.array(z.string()).optional(),
  supportedVisaTypes: z.array(z.enum(['TOURIST', 'BUSINESS', 'WORK', 'TRANSIT', 'CREW', 'OTHER'])).optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

type EmbassyFormValues = z.infer<typeof embassySchema>;

const EmbassyRegisterPage = () => {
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

  const form = useForm<EmbassyFormValues>({
    resolver: zodResolver(embassySchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      name: '',
      country: '',
      address: '',
      phone: '',
      supportedCountries: [],
      supportedVisaTypes: visaTypes,
    },
  });

  const onSubmit = async (data: EmbassyFormValues) => {
    setError(null);
    setLoading(true);
    try {
      const { confirmPassword, ...registrationData } = data;
      const result = await authService.registerEmbassy(registrationData);
      if (result) {
        setSuccess(true);
      }
    } catch (err: any) {
      console.error('Embassy registration error:', err);
      const errorMessage = err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || err.message || 'Registration failed. Please try again.';
      setError(getFriendlyErrorMessage(errorMessage));
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = (value: string) => {
    form.setValue('password', value);
    const validation = validatePasswordStrength(value);
    setPasswordValidation(validation);
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-green-100 flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-xl shadow-2xl p-8 text-center">
            <div className="text-6xl mb-4">✅</div>
            <h2 className="text-2xl font-bold text-green-700 mb-4">Registration Successful!</h2>
            <p className="text-gray-700 mb-6">
              We've sent a verification email to your inbox. Please check your email and click the verification link to activate your account.
            </p>
            <div className="space-y-2">
              <Button
                onClick={() => navigate('/login')}
                className="w-full bg-green-600 text-white hover:bg-green-700"
              >
                Go to Login
              </Button>
              <Link to="/" className="block text-sm text-gray-600 hover:text-green-700">
                ← Back to home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-green-100 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-xl shadow-2xl p-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-green-700 mb-2">🏛️ Embassy Registration</h1>
            <p className="text-gray-600 mb-2">Create your embassy account to process visa applications</p>
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-xs text-blue-800">
                <strong>Note:</strong> This is a dedicated registration page for embassies. 
                If you received an invitation link, you're in the right place.
              </p>
            </div>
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
                      <Input type="email" placeholder="embassy@example.com" {...field} />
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
                        placeholder="Enter password"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          handlePasswordChange(e.target.value);
                        }}
                      />
                    </FormControl>
                    {passwordValidation && (
                      <div className="text-xs space-y-1 mt-1">
                        <div className={passwordValidation.checks.length ? 'text-green-600' : 'text-gray-400'}>
                          {passwordValidation.checks.length ? '✓' : '○'} At least 8 characters
                        </div>
                        <div className={passwordValidation.checks.uppercase ? 'text-green-600' : 'text-gray-400'}>
                          {passwordValidation.checks.uppercase ? '✓' : '○'} One uppercase letter
                        </div>
                        <div className={passwordValidation.checks.lowercase ? 'text-green-600' : 'text-gray-400'}>
                          {passwordValidation.checks.lowercase ? '✓' : '○'} One lowercase letter
                        </div>
                        <div className={passwordValidation.checks.number ? 'text-green-600' : 'text-gray-400'}>
                          {passwordValidation.checks.number ? '✓' : '○'} One number
                        </div>
                        <div className={passwordValidation.checks.special ? 'text-green-600' : 'text-gray-400'}>
                          {passwordValidation.checks.special ? '✓' : '○'} One special character (@$!%*?&)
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
                      <Input type="password" placeholder="Confirm password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Embassy Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Embassy of China in Philippines" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="country"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Country *</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., China" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Input placeholder="Embassy address (optional)" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
                    <FormControl>
                      <Input placeholder="Contact phone (optional)" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="supportedVisaTypes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Supported Visa Types</FormLabel>
                    <FormControl>
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        {visaTypes.map((type) => (
                          <label key={type} className="flex items-center space-x-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={field.value?.includes(type as any)}
                              onChange={(e) => {
                                const current = field.value || [];
                                if (e.target.checked) {
                                  field.onChange([...current, type]);
                                } else {
                                  field.onChange(current.filter((v) => v !== type));
                                }
                              }}
                              className="rounded border-gray-300"
                            />
                            <span className="text-sm text-gray-700">{type}</span>
                          </label>
                        ))}
                      </div>
                    </FormControl>
                    <FormDescription>
                      Select the visa types your embassy processes (default: all types)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-green-600 text-white hover:bg-green-700"
              >
                {loading ? 'Registering...' : 'Register Embassy'}
              </Button>
            </form>
          </Form>

          <div className="mt-6 text-center space-y-2">
            <p className="text-sm text-gray-600">
              Already have an account?{' '}
              <Link to="/login" className="text-green-600 hover:text-green-700 font-medium">
                Login here
              </Link>
            </p>
            <Link to="/" className="block text-sm text-gray-600 hover:text-green-700">
              ← Back to home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmbassyRegisterPage;

