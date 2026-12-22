'use client';

import Image from 'next/image';
import SignInForm from './sign-in-form';
import AuthWrapperOne from '@/app/shared/auth-layout/auth-wrapper-one';
import UnderlineShape from '@/components/shape/underline';
import { useTranslation } from 'react-i18next';

export default function LoginScreen() {
  const { t } = useTranslation('pages');

  return (
    <AuthWrapperOne
      title={
        <>
          {t('login_title_before')}{' '}
          <span className="relative inline-block">
            {t('login_title_highlight')}
            <UnderlineShape className="absolute -bottom-2 start-0 h-2.5 w-24 text-blue md:w-28 xl:-bottom-1.5 xl:w-36" />
          </span>{' '}
          {t('login_title_after')}
        </>
      }
      description={t('login_description')}
      bannerTitle={t('login_banner_title')}
      bannerDescription={t('login_banner_description')}
      isSocialLoginActive={true}
      pageImage={
        <div className="relative mx-auto aspect-[4/3.37] w-[500px] xl:w-[620px] 2xl:w-[820px]">
          <Image
            src={
              'https://isomorphic-furyroad.s3.amazonaws.com/public/auth/sign-up.webp'
            }
            alt="Sign Up Thumbnail"
            fill
            priority
            sizes="(max-width: 768px) 100vw"
            className="object-cover"
          />
        </div>
      }
    >
      <SignInForm />
    </AuthWrapperOne>
  );
}
