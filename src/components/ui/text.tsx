'use client';

import React from 'react';
import { Text as RizzText, Title as RizzTitle } from 'rizzui';
import { useTranslation } from 'react-i18next';
import { translateUiNode } from '@/utils/translate-ui-string';

type TitleProps = React.ComponentProps<typeof RizzTitle>;
type TextProps = React.ComponentProps<typeof RizzText>;

export const Title = React.forwardRef<HTMLHeadingElement, TitleProps>(
  function Title({ children, ...props }, ref) {
    const { t } = useTranslation('forms');
    return (
      <RizzTitle {...props} ref={ref}>
        {translateUiNode(children, t)}
      </RizzTitle>
    );
  }
);

Title.displayName = 'Title';

export const Text = React.forwardRef<HTMLElement, TextProps>(
  function Text({ children, ...props }, ref) {
    const { t } = useTranslation('forms');
    return (
      <RizzText {...props} ref={ref}>
        {translateUiNode(children, t)}
      </RizzText>
    );
  }
);

Text.displayName = 'Text';
