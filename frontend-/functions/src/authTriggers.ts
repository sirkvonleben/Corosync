import * as functions from 'firebase-functions/v1';
import { getAuth } from 'firebase-admin/auth';

export const sendVerificationEmail = functions.auth.user().onCreate(async (user: any) => {
  const email = user.email;
  
  if (!email) return;

  const actionCodeSettings = {
    url: 'https://auth.expo.io/@sakrilegsoftware/CoroSync',
    handleCodeInApp: true,
  };

  try {
    const link = await getAuth().generateEmailVerificationLink(email, actionCodeSettings);
    console.log(`Enlace de verificación para ${email}: ${link}`);
  } catch (error) {
    console.error('Error enviando el correo de verificación:', error);
  }
});