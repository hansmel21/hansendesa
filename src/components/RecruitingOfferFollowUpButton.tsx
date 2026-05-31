import React from 'react';

import Button from './Button';
import type { OfferFollowUpOption } from '../engine/recruitingOfferFollowUpEngine';

interface RecruitingOfferFollowUpButtonProps {
  option: OfferFollowUpOption;
  onPress: () => void;
}

export default function RecruitingOfferFollowUpButton({
  option,
  onPress,
}: RecruitingOfferFollowUpButtonProps) {
  return (
    <Button
      label={option.type}
      onPress={onPress}
      disabled={option.disabled}
      variant="secondary"
      caption={option.disabled ? option.reason || 'Follow-up is unavailable right now.' : 'Non-binding follow-up only.'}
    />
  );
}
