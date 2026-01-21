import { Link } from 'react-router-dom';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-ocean-blue-dark via-ocean-blue to-ocean-blue-light">
      {/* Navigation */}
      <nav className="bg-white/10 backdrop-blur-md border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-white">
                🌊 Ocean Gate
              </h1>
            </div>
            <div className="flex gap-4">
              <Link
                to="/login"
                className="text-white hover:text-ocean-yellow transition-colors font-semibold"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="btn-secondary"
              >
                Register
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6">
            Welcome to Ocean Gate
          </h1>
          <p className="text-xl md:text-2xl text-white/90 mb-8 max-w-3xl mx-auto">
            Your gateway to seamless seafarer management and visa processing.
            Connect seafarers with manning agencies and streamline your journey.
          </p>
          <div className="flex gap-4 justify-center">
            <Link to="/register/seafarer" className="btn-secondary text-lg px-8 py-4">
              Register as Seafarer
            </Link>
            <Link to="/register/agency" className="btn-outline text-lg px-8 py-4 bg-white/10 text-white border-white hover:bg-white hover:text-ocean-blue">
              Register as Agency
            </Link>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-center text-ocean-blue mb-12">
            Why Choose Ocean Gate?
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="bg-gradient-to-br from-ocean-blue-light to-ocean-blue p-8 rounded-xl text-white shadow-lg">
              <div className="text-5xl mb-4">⚓</div>
              <h3 className="text-2xl font-bold mb-4">Seafarer Portal</h3>
              <p className="text-white/90">
                Create your account, upload documents, and get your unique ID for easy access by manning agencies.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-gradient-to-br from-ocean-yellow-light to-ocean-yellow p-8 rounded-xl text-white shadow-lg">
              <div className="text-5xl mb-4">🏢</div>
              <h3 className="text-2xl font-bold mb-4">Manning Agency</h3>
              <p className="text-white/90">
                Manage seafarers, confirm employment, and streamline your recruitment process with our platform.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-gradient-to-br from-ocean-red-light to-ocean-red-DEFAULT p-8 rounded-xl text-white shadow-lg">
              <div className="text-5xl mb-4">📋</div>
              <h3 className="text-2xl font-bold mb-4">Document Management</h3>
              <p className="text-white/90">
                Secure document upload and verification system for passports, Seafarer's Record Book, and certificates.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Process Section */}
      <div className="bg-gradient-to-br from-gray-50 to-gray-100 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-center text-ocean-blue mb-12">
            How It Works
          </h2>
          <div className="grid md:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-lg shadow-md text-center">
              <div className="w-16 h-16 bg-ocean-blue rounded-full flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4">
                1
              </div>
              <h3 className="text-xl font-bold text-ocean-blue mb-2">Create Account</h3>
              <p className="text-gray-600">Register as a seafarer or manning agency</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-md text-center">
              <div className="w-16 h-16 bg-ocean-yellow rounded-full flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4">
                2
              </div>
              <h3 className="text-xl font-bold text-ocean-yellow mb-2">Upload Documents</h3>
              <p className="text-gray-600">Submit required documents for verification</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-md text-center">
              <div className="w-16 h-16 bg-ocean-red-DEFAULT rounded-full flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4">
                3
              </div>
              <h3 className="text-xl font-bold text-ocean-red-DEFAULT mb-2">Get Verified</h3>
              <p className="text-gray-600">Complete email verification and validation</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-md text-center">
              <div className="w-16 h-16 bg-ocean-blue rounded-full flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4">
                4
              </div>
              <h3 className="text-xl font-bold text-ocean-blue mb-2">Start Working</h3>
              <p className="text-gray-600">Connect and begin your journey</p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-ocean-blue-darker text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8">
            <div>
              <h3 className="text-2xl font-bold mb-4">🌊 Ocean Gate</h3>
              <p className="text-white/80">
                Streamlining seafarer management and visa processing for the maritime industry.
              </p>
            </div>
            <div>
              <h4 className="text-lg font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2">
                <li>
                  <Link to="/login" className="text-white/80 hover:text-ocean-yellow">
                    Login
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="text-white/80 hover:text-ocean-yellow">
                    Register
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-lg font-semibold mb-4">Contact</h4>
              <p className="text-white/80">
                Email: support@oceangate.com
              </p>
            </div>
          </div>
          <div className="border-t border-white/20 mt-8 pt-8 text-center text-white/60">
            <p>&copy; 2024 Ocean Gate. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;

