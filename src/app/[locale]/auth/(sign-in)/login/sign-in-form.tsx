'use client';

import Link from 'next/link';
import { useState } from 'react';
// import { signIn } from 'next-auth/react';
import { useLogin } from '@/framework/auth'
import { SubmitHandler } from 'react-hook-form';
import { PiArrowRightBold } from 'react-icons/pi';
import { Password } from '@/components/ui/password';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form } from '@/components/ui/form';
// import { Text } from '@/components/ui/text';
import { routes } from '@/config/routes';
import { loginSchema, LoginSchema } from '@/utils/validators/login.schema';
import { useTranslation } from 'react-i18next';


const initialValues: LoginSchema = {
  email: '',
  password: '',
  rememberMe: true,
};

export default function SignInForm() {
  const { t } = useTranslation('pages');
  //TODO: why we need to reset it here
  const [reset, setReset] = useState({});
  const { mutate: Login, isPending } = useLogin()
  const onSubmit: SubmitHandler<LoginSchema> = (data) => {
    Login(data)
    // signIn('credentials', {
    //   ...data,
    // });
    // setReset({ email: "", password: "", isRememberMe: false });
  };

  return (
    <>
      <Form<LoginSchema>
        validationSchema={loginSchema}
        resetValues={reset}
        onSubmit={onSubmit}
        useFormProps={{
          mode: 'onChange',
          defaultValues: initialValues,
        }}
      >
        {({ register, formState: { errors } }) => (
          <div className="space-y-5">
            <Input
              type="email"
              size="lg"
              label={t('login_email')}
              placeholder={t('login_email_placeholder')}
              color="info"
              className="[&>label>span]:font-medium"
              inputClassName="text-sm"
              {...register('email')}
              error={errors.email?.message}
            />
            <Password
              label={t('login_password')}
              placeholder={t('login_password_placeholder')}
              size="lg"
              className="[&>label>span]:font-medium"
              inputClassName="text-sm"
              color="info"
              {...register('password')}
              error={errors.password?.message}
            />
            <div className="flex items-center justify-between pb-2">
              <Checkbox
                {...register('rememberMe')}
                label={t('login_remember')}
                color="info"
                variant="flat"
                className="[&>label>span]:font-medium"
              />
              <Link
                href={routes.auth.forgotPassword1}
                className="h-auto p-0 text-sm font-semibold text-blue underline transition-colors hover:text-gray-900 hover:no-underline"
              >
                {t('login_forgot')}
              </Link>
            </div>
            <Button className="w-full" isLoading={isPending} type="submit" size="lg" color="danger">
              <span>{t('login_submit')}</span>{' '}
              <PiArrowRightBold className="ms-2 mt-0.5 h-6 w-6 rtl:rotate-180" />
            </Button>
          </div>
        )}
      </Form>
      {/* <Text className="mt-6 text-center leading-loose text-gray-500 lg:mt-8 lg:text-start">
        Don’t have an account?{' '}
        <Link
          href={routes.auth.signUp1}
          className="font-semibold text-gray-700 transition-colors hover:text-blue"
        >
          Sign Up
        </Link>
      </Text> */}
    </>
  );
}
