import React from 'react';

import Button from './Button';

interface PrimaryActionButtonProps {
  label: string;
  caption?: string;
  onPress?: () => void;
  disabled?: boolean;
}

export default function PrimaryActionButton({
  label,
  caption,
  onPress,
  disabled,
}: PrimaryActionButtonProps) {
  return <Button label={label} caption={caption} onPress={onPress} disabled={disabled} />;
}
