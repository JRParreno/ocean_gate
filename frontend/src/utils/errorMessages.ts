/**
 * Converts backend error messages to user-friendly messages
 */
export const getFriendlyErrorMessage = (error: string): string => {
  const errorLower = error.toLowerCase();

  // Email errors
  if (errorLower.includes('email already registered') || errorLower.includes('email already exists')) {
    return 'This email is already registered. Please use a different email or try logging in.';
  }

  if (errorLower.includes('invalid email')) {
    return 'Please enter a valid email address.';
  }

  // Password errors
  if (errorLower.includes('password') && errorLower.includes('required')) {
    return 'Password is required.';
  }

  if (errorLower.includes('password') && errorLower.includes('invalid')) {
    return 'Invalid password. Please check your password and try again.';
  }

  // Authentication errors
  if (errorLower.includes('invalid credentials')) {
    return 'The email or password you entered is incorrect. Please try again.';
  }

  if (errorLower.includes('verify your email') || errorLower.includes('email not verified')) {
    return 'Please verify your email address before logging in. Check your inbox for the verification link.';
  }

  // Agency code errors
  if (errorLower.includes('agency code already exists')) {
    return 'This agency code is already registered. Please use a different agency code.';
  }

  // Validation errors
  if (errorLower.includes('validation') || errorLower.includes('invalid')) {
    return 'Please check your input and make sure all required fields are filled correctly.';
  }

  // Network/Server errors
  if (errorLower.includes('network') || errorLower.includes('timeout')) {
    return 'Network error. Please check your internet connection and try again.';
  }

  if (errorLower.includes('server error') || errorLower.includes('internal server error')) {
    return 'Something went wrong on our end. Please try again in a moment.';
  }

  // Default: return the original error if no match
  return error;
};

/**
 * Validates password strength and returns validation status
 */
export const validatePasswordStrength = (password: string): {
  isValid: boolean;
  checks: {
    length: boolean;
    uppercase: boolean;
    lowercase: boolean;
    number: boolean;
    special: boolean;
  };
} => {
  const checks = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[@$!%*?&]/.test(password),
  };

  return {
    isValid: Object.values(checks).every(check => check),
    checks,
  };
};

