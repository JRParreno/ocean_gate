import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const RegisterPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-ocean-blue-dark via-ocean-blue to-ocean-blue-light flex items-center justify-center px-4">
      <div className="w-full max-w-2xl">
        <div className="bg-white rounded-xl shadow-2xl p-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-ocean-blue mb-2">🌊 Ocean Gate</h1>
            <h2 className="text-2xl font-semibold text-gray-800 mb-2">Create Your Account</h2>
            <p className="text-gray-600">Choose your registration type</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Seafarer Registration Card */}
            <div className="bg-gradient-to-br from-ocean-blue-light to-ocean-blue p-6 rounded-lg text-white">
              <div className="text-4xl mb-4">⚓</div>
              <h3 className="text-xl font-bold mb-3">Seafarer</h3>
              <p className="text-white/90 mb-4 text-sm">
                Register as a seafarer to get your unique ID and start your journey.
              </p>
              <Link to="/register/seafarer" className="block">
                <Button className="w-full bg-white text-ocean-blue hover:bg-gray-100">
                  Register as Seafarer
                </Button>
              </Link>
            </div>

            {/* Manning Agency Registration Card */}
            <div className="bg-gradient-to-br from-ocean-yellow-light to-ocean-yellow p-6 rounded-lg text-white">
              <div className="text-4xl mb-4">🏢</div>
              <h3 className="text-xl font-bold mb-3">Manning Agency</h3>
              <p className="text-white/90 mb-4 text-sm">
                Register your manning agency to manage seafarers and confirm employment.
              </p>
              <Link to="/register/agency" className="block">
                <Button className="w-full bg-white text-ocean-yellow hover:bg-gray-100">
                  Register as Agency
                </Button>
              </Link>
            </div>
          </div>

          <div className="mt-6 text-center">
            <p className="text-gray-600">
              Already have an account?{' '}
              <Link to="/login" className="text-ocean-blue hover:underline font-semibold">
                Sign in here
              </Link>
            </p>
          </div>

          <div className="mt-4 text-center">
            <Link
              to="/"
              className="text-sm text-gray-600 hover:text-ocean-blue"
            >
              ← Back to home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;

