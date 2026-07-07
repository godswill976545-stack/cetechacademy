import * as yup from 'yup';

/** Password policy: min 8, at least one upper, one lower, one number. */
const passwordRules = yup
  .string()
  .required('Password is required')
  .min(8, 'Password must be at least 8 characters')
  .matches(/[a-z]/, 'Include at least one lowercase letter')
  .matches(/[A-Z]/, 'Include at least one uppercase letter')
  .matches(/[0-9]/, 'Include at least one number');

export const loginSchema = yup.object({
  email: yup.string().trim().required('Enter your email address').email('Invalid email address'),
  password: yup.string().required('Enter your password'),
});

export const signupSchema = yup.object({
  fullName: yup
    .string()
    .trim()
    .required('Enter your full name')
    .test('has-two-names', 'Enter your first and last name', (value) =>
      value ? value.trim().split(/\s+/).length >= 2 : false
    ),
  email: yup.string().trim().required('Enter your email address').email('Invalid email address'),
  password: passwordRules,
});

export const otpSchema = yup.object({
  code: yup
    .string()
    .required('Enter the verification code')
    .matches(/^\d{6}$/, 'Code must be 6 digits'),
});

export const contactSchema = yup.object({
  name: yup
    .string()
    .trim()
    .required('Enter your name')
    .min(2, 'Name is too short')
    .max(100, 'Name is too long'),
  email: yup.string().trim().required('Enter your email address').email('Invalid email address'),
  program: yup
    .string()
    .trim()
    .required('Select a program')
    .min(2, 'Invalid program')
    .max(100, 'Invalid program'),
});

export const paymentSchema = yup.object({
  firstName: yup.string().trim().required('Enter your first name').max(60, 'Too long'),
  lastName: yup.string().trim().required('Enter your last name').max(60, 'Too long'),
  email: yup.string().trim().required('Enter your email address').email('Invalid email address'),
  course: yup.string().required('Select a course'),
});

export type LoginValues = yup.InferType<typeof loginSchema>;
export type SignupValues = yup.InferType<typeof signupSchema>;
export type ContactValues = yup.InferType<typeof contactSchema>;
export type PaymentValues = yup.InferType<typeof paymentSchema>;
