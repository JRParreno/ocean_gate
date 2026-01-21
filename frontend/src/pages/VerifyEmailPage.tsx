import { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import authService from '@/services/authService';

const VerifyEmailPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState<string>('');

  useEffect(() => {
    const token = searchParams.get('token');
    
    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing');
      return;
    }

    const verifyEmail = async () => {
      try {
        const response = await authService.verifyEmail(token);
        setStatus('success');
        setMessage(response.message || 'Email verified successfully!');
      } catch (err: any) {
        setStatus('error');
        setMessage(err.response?.data?.error || 'Email verification failed. The token may be invalid or expired.');
      }
    };

    verifyEmail();
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-ocean-blue-dark via-ocean-blue to-ocean-blue-light flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-xl shadow-2xl p-8 text-center">
          {status === 'loading' && (
            <>
              <div className="text-6xl mb-4 animate-pulse">⏳</div>
              <h2 className="text-2xl font-bold text-ocean-blue mb-4">Verifying Email...</h2>
              <p className="text-gray-600">Please wait while we verify your email address.</p>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="text-6xl mb-4">✅</div>
              <h2 className="text-2xl font-bold text-green-600 mb-4">Email Verified!</h2>
              <p className="text-gray-700 mb-6">{message}</p>
              <div className="space-y-2">
                <Button
                  onClick={() => navigate('/login')}
                  className="w-full btn-primary"
                >
                  Go to Login
                </Button>
                <Link to="/" className="block text-sm text-gray-600 hover:text-ocean-blue">
                  ← Back to home
                </Link>
              </div>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="text-6xl mb-4">❌</div>
              <h2 className="text-2xl font-bold text-red-600 mb-4">Verification Failed</h2>
              <p className="text-gray-700 mb-6">{message}</p>
              <div className="space-y-2">
                <Button
                  onClick={() => navigate('/login')}
                  className="w-full btn-primary"
                >
                  Go to Login
                </Button>
                <Link to="/" className="block text-sm text-gray-600 hover:text-ocean-blue">
                  ← Back to home
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default VerifyEmailPage;

