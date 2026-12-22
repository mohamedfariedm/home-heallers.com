import { metaObject } from '@/config/site.config';
import LoginScreen from './login-screen';

export const metadata = {
  ...metaObject('login'),
};

export default function SignIn() {
  return <LoginScreen />;
}
