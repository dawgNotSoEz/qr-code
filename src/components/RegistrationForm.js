import React, { useRef } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../config/firebase';
import ReCAPTCHA from 'react-google-recaptcha';

const phoneRegex = /^(?:\+91)?[6-9][0-9]{9}$/;
const regNoRegex = /^[0-9]{9}$/;

const ValidationSchema = Yup.object().shape({
  name: Yup.string().required('Required'),
  registrationNumber: Yup.string().matches(regNoRegex, 'Registration number must be 9 digits').required('Required'),
  phone: Yup.string().matches(phoneRegex, 'Phone must be 10 digits or +91...').required('Required'),
  email: Yup.string().email('Invalid email').required('Required'),
  branch: Yup.string().required('Required'),
  year: Yup.string().required('Required'),
});

export default function RegistrationForm({ onSuccess }) {
  const recaptchaRef = useRef();

  async function checkDuplicate(registrationNumber, phone) {
    const col = collection(db, 'participants');
    const q = query(col, where('registrationNumber', '==', registrationNumber), where('phone', '==', phone));
    const snap = await getDocs(q);
    return !snap.empty;
  }

  async function handleSubmit(values, { setSubmitting, setErrors }) {
    try {
      const duplicate = await checkDuplicate(values.registrationNumber, values.phone);
      if (duplicate) {
        setErrors({ general: 'A participant with this registration number and phone already exists.' });
        setSubmitting(false);
        return;
      }
      // Get reCAPTCHA token
      const recaptchaToken = await recaptchaRef.current.executeAsync();
      recaptchaRef.current.reset();
      // Call cloud function to register participant, create UID, QR, upload image, and send email
      const registerFn = httpsCallable(functions, 'registerParticipant');
      const resp = await registerFn({ ...values, recaptchaToken });
      const data = resp.data;
      onSuccess && onSuccess(data);
    } catch (err) {
      setErrors({ general: err.message || 'Registration failed' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container">
      <h2>Register for event</h2>
      <Formik
        initialValues={{ name: '', registrationNumber: '', phone: '', email: '', branch: '', year: '' }}
        validationSchema={ValidationSchema}
        onSubmit={handleSubmit}
      >
        {({ isSubmitting, errors }) => (
          <Form>
            {errors.general && <div style={{ color: 'red' }}>{errors.general}</div>}
            <div>
              <label>Name</label>
              <Field name="name" />
              <ErrorMessage name="name" component="div" style={{ color: 'red' }} />
            </div>
            <div>
              <label>Registration Number</label>
              <Field name="registrationNumber" />
              <ErrorMessage name="registrationNumber" component="div" style={{ color: 'red' }} />
            </div>
            <div>
              <label>Phone</label>
              <Field name="phone" />
              <ErrorMessage name="phone" component="div" style={{ color: 'red' }} />
            </div>
            <div>
              <label>Email</label>
              <Field name="email" />
              <ErrorMessage name="email" component="div" style={{ color: 'red' }} />
            </div>
            <div>
              <label>Branch</label>
              <Field name="branch" />
              <ErrorMessage name="branch" component="div" style={{ color: 'red' }} />
            </div>
            <div>
              <label>Year</label>
              <Field name="year" />
              <ErrorMessage name="year" component="div" style={{ color: 'red' }} />
            </div>
            <ReCAPTCHA
              ref={recaptchaRef}
              sitekey={process.env.REACT_APP_RECAPTCHA_SITE_KEY}
              size="invisible"
            />
            <div style={{ marginTop: 12 }}>
              <button type="submit" disabled={isSubmitting}>Register</button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}
